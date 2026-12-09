import mongoose from "mongoose";
import bcrypt from "bcryptjs";

export const PERMISSIONS = ["view-reports", "manage-tasks", "billing"];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      // not globally unique: a member's email is unique per owner account,
      // and the same email may also exist as an independent owner account
      index: true,
    },
    mobile: { type: String, trim: true, index: true },
    password: { type: String }, // only for authProvider "local" and members
    authProvider: {
      type: String,
      enum: ["local", "google", "mobile"],
      required: true,
    },
    googleId: { type: String },

    // platform-level role (owners only; members are always "user")
    role: { type: String, enum: ["user", "editor", "admin"], default: "user" },

    // IAM-style account scoping
    accountType: { type: String, enum: ["owner", "member"], default: "owner" },
    accountId: { type: String, index: true }, // short public id, owners only
    ownerAccount: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // members only
    permissions: [{ type: String, enum: PERMISSIONS }], // members only
  },
  { timestamps: true }
);

// one member per email per owner account
userSchema.index(
  { email: 1, ownerAccount: 1 },
  { unique: true, partialFilterExpression: { accountType: "member" } }
);

userSchema.pre("save", async function () {
  if (this.password && this.isModified("password")) {
    this.password = await bcrypt.hash(this.password, 10);
  }
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.methods.toSafeJSON = function () {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    mobile: this.mobile,
    hasPassword: !!this.password,
    authProvider: this.authProvider,
    role: this.role,
    accountType: this.accountType,
    accountId: this.accountId,
    ownerAccount: this.ownerAccount,
    permissions: this.permissions,
  };
};

const User = mongoose.model("User", userSchema);
export default User;
