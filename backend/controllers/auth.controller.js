import { OAuth2Client } from "google-auth-library";
import User from "../models/User.js";
import { setAuthCookie, clearAuthCookie } from "../utils/generateToken.js";
import { issueOtp, verifyOtp } from "../utils/otpStore.js";
import { generateAccountId } from "../utils/accountId.js";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const findOwnerByEmail = (email) =>
  User.findOne({ email: email.toLowerCase(), accountType: "owner" });

// ---------- Email / password ----------

export const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const existing = await findOwnerByEmail(email);
    if (existing) {
      if (existing.password) {
        return res.status(409).json({ message: "This email is already registered. Please log in." });
      }
      // Account exists via Google/OTP but has no password yet — don't create a duplicate.
      return res.status(409).json({
        message:
          "This email is already registered via Google or Mobile OTP. Log in with that method, then set a password from your profile.",
      });
    }

    const user = await User.create({
      name,
      email,
      password,
      authProvider: "local",
      accountType: "owner",
      accountId: await generateAccountId(),
    });
    await setAuthCookie(res, user._id);
    res.status(201).json({ user: user.toSafeJSON() });
  } catch (err) {
    console.error("signup:", err);
    res.status(500).json({ message: "Something went wrong during signup" });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await findOwnerByEmail(email);
    if (!user) {
      return res.status(404).json({ message: "No account found with this email. Please sign up." });
    }
    if (!user.password) {
      return res.status(403).json({
        message:
          "No password set for this account yet. Log in with Google or Mobile OTP, then set a password from your profile.",
      });
    }

    const valid = await user.comparePassword(password);
    if (!valid) {
      return res.status(401).json({ message: "Incorrect password" });
    }

    await setAuthCookie(res, user._id);
    res.json({ user: user.toSafeJSON() });
  } catch (err) {
    console.error("login:", err);
    res.status(500).json({ message: "Something went wrong during login" });
  }
};

// ---------- Mobile OTP ----------

export const requestOtp = async (req, res) => {
  try {
    const { mobile } = req.body;
    if (!mobile || !/^\+?\d{10,15}$/.test(mobile)) {
      return res.status(400).json({ message: "Enter a valid mobile number (10-15 digits)" });
    }

    const existing = await User.findOne({ mobile, accountType: "owner" });

    issueOtp(mobile);
    res.json({
      message: "OTP sent (check the backend console — SMS is mocked in this demo)",
      newUser: !existing,
    });
  } catch (err) {
    console.error("requestOtp:", err);
    res.status(500).json({ message: "Could not send OTP" });
  }
};

export const verifyOtpLogin = async (req, res) => {
  try {
    const { mobile, otp, name } = req.body;
    if (!mobile || !otp) {
      return res.status(400).json({ message: "Mobile number and OTP are required" });
    }

    const result = verifyOtp(mobile, otp);
    if (!result.ok) {
      return res.status(401).json({ message: result.reason });
    }

    // Verifying the OTP proves ownership of the number, so it's a valid login
    // method for the account regardless of how the account was originally created.
    let user = await User.findOne({ mobile, accountType: "owner" });
    if (!user) {
      user = await User.create({
        name: name?.trim() || `User ${mobile.slice(-4)}`,
        mobile,
        authProvider: "mobile",
        accountType: "owner",
        accountId: await generateAccountId(),
      });
    }

    await setAuthCookie(res, user._id);
    res.json({ user: user.toSafeJSON() });
  } catch (err) {
    console.error("verifyOtpLogin:", err);
    res.status(500).json({ message: "Something went wrong verifying the OTP" });
  }
};

// ---------- Google ----------

export const googleAuth = async (req, res) => {
  try {
    const { credential } = req.body;
    if (!credential) {
      return res.status(400).json({ message: "Missing Google credential" });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const { email, name, sub: googleId } = ticket.getPayload();

    // A verified Google token proves ownership of the email, so it's a valid
    // login method for the account regardless of how it was originally created.
    let user = await findOwnerByEmail(email);
    if (user) {
      if (!user.googleId) {
        user.googleId = googleId;
        await user.save();
      }
    } else {
      user = await User.create({
        name,
        email,
        googleId,
        authProvider: "google",
        accountType: "owner",
        accountId: await generateAccountId(),
      });
    }

    await setAuthCookie(res, user._id);
    res.json({ user: user.toSafeJSON() });
  } catch (err) {
    console.error("googleAuth:", err);
    res.status(401).json({ message: "Google sign-in failed. Please try again." });
  }
};

// ---------- Profile (edit own account) ----------

export const updateProfile = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Name is required" });
    }
    req.user.name = name.trim();
    await req.user.save();
    res.json({ user: req.user.toSafeJSON() });
  } catch (err) {
    console.error("updateProfile:", err);
    res.status(500).json({ message: "Could not update profile" });
  }
};

export const setPassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters" });
    }
    if (req.user.password) {
      if (!currentPassword) {
        return res.status(400).json({ message: "Current password is required" });
      }
      const valid = await req.user.comparePassword(currentPassword);
      if (!valid) {
        return res.status(401).json({ message: "Current password is incorrect" });
      }
    }
    req.user.password = newPassword;
    await req.user.save();
    res.json({ user: req.user.toSafeJSON() });
  } catch (err) {
    console.error("setPassword:", err);
    res.status(500).json({ message: "Could not set password" });
  }
};

export const requestProfileMobileOtp = async (req, res) => {
  try {
    const { mobile } = req.body;
    if (!mobile || !/^\+?\d{10,15}$/.test(mobile)) {
      return res.status(400).json({ message: "Enter a valid mobile number (10-15 digits)" });
    }
    const existing = await User.findOne({ mobile, accountType: "owner" });
    if (existing && String(existing._id) !== String(req.user._id)) {
      return res.status(409).json({ message: "This mobile number is already linked to another account" });
    }
    issueOtp(mobile);
    res.json({ message: "OTP sent (check the backend console — SMS is mocked in this demo)" });
  } catch (err) {
    console.error("requestProfileMobileOtp:", err);
    res.status(500).json({ message: "Could not send OTP" });
  }
};

export const verifyProfileMobileOtp = async (req, res) => {
  try {
    const { mobile, otp } = req.body;
    if (!mobile || !otp) {
      return res.status(400).json({ message: "Mobile number and OTP are required" });
    }
    const result = verifyOtp(mobile, otp);
    if (!result.ok) {
      return res.status(401).json({ message: result.reason });
    }
    const existing = await User.findOne({ mobile, accountType: "owner" });
    if (existing && String(existing._id) !== String(req.user._id)) {
      return res.status(409).json({ message: "This mobile number is already linked to another account" });
    }
    req.user.mobile = mobile;
    await req.user.save();
    res.json({ user: req.user.toSafeJSON() });
  } catch (err) {
    console.error("verifyProfileMobileOtp:", err);
    res.status(500).json({ message: "Something went wrong verifying the OTP" });
  }
};

// ---------- Member (IAM-style) login ----------

export const memberLogin = async (req, res) => {
  try {
    const { accountId, email, password } = req.body;
    if (!accountId || !email || !password) {
      return res.status(400).json({ message: "Account ID, email and password are required" });
    }

    const owner = await User.findOne({ accountId, accountType: "owner" });
    if (!owner) {
      return res.status(404).json({ message: "No account found with this Account ID" });
    }

    const member = await User.findOne({
      accountType: "member",
      ownerAccount: owner._id,
      email: email.toLowerCase(),
    });
    if (!member) {
      return res.status(404).json({ message: "No member with this email in that account" });
    }

    const valid = await member.comparePassword(password);
    if (!valid) {
      return res.status(401).json({ message: "Incorrect password" });
    }

    await setAuthCookie(res, member._id);
    res.json({ user: member.toSafeJSON() });
  } catch (err) {
    console.error("memberLogin:", err);
    res.status(500).json({ message: "Something went wrong during member login" });
  }
};

// ---------- Session ----------

export const me = async (req, res) => {
  const payload = req.user.toSafeJSON();
  if (req.user.accountType === "member" && req.user.ownerAccount) {
    const owner = await User.findById(req.user.ownerAccount).select("name accountId");
    payload.ownerInfo = owner ? { name: owner.name, accountId: owner.accountId } : null;
  }
  res.json({ user: payload });
};

export const logout = (req, res) => {
  clearAuthCookie(res);
  res.json({ message: "Logged out" });
};
