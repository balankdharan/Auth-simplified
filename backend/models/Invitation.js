import mongoose from "mongoose";
import { PERMISSIONS } from "./User.js";

const invitationSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    token: { type: String, required: true, unique: true },
    permissions: [{ type: String, enum: PERMISSIONS }],
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "revoked", "expired"],
      default: "pending",
    },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

invitationSchema.methods.isUsable = function () {
  return this.status === "pending" && this.expiresAt > new Date();
};

const Invitation = mongoose.model("Invitation", invitationSchema);
export default Invitation;
