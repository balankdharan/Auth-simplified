import User, { PERMISSIONS } from "../models/User.js";
import Invitation from "../models/Invitation.js";
import { generateInviteToken } from "../utils/accountId.js";
import { setAuthCookie } from "../utils/generateToken.js";

const INVITE_TTL_MS = 48 * 60 * 60 * 1000; // 48h

const requireOwner = (req, res) => {
  if (req.user.accountType !== "owner") {
    res.status(403).json({ message: "Only the account owner can manage the team" });
    return false;
  }
  return true;
};

// POST /api/team/invite
export const inviteMember = async (req, res) => {
  try {
    if (!requireOwner(req, res)) return;
    const { email, permissions } = req.body;

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ message: "Enter a valid email address" });
    }
    if (!Array.isArray(permissions) || permissions.length === 0) {
      return res.status(400).json({ message: "Select at least one permission" });
    }
    if (permissions.some((p) => !PERMISSIONS.includes(p))) {
      return res.status(400).json({ message: "Invalid permission selected" });
    }

    const existingMember = await User.findOne({
      accountType: "member",
      ownerAccount: req.user._id,
      email: email.toLowerCase(),
    });
    if (existingMember) {
      return res.status(409).json({ message: "This person is already a member of your account" });
    }

    const existingInvite = await Invitation.findOne({
      email: email.toLowerCase(),
      invitedBy: req.user._id,
      status: "pending",
      expiresAt: { $gt: new Date() },
    });
    if (existingInvite) {
      return res.status(409).json({
        message: "There is already a pending invitation for this email. Revoke it first to re-invite.",
      });
    }

    const invitation = await Invitation.create({
      email,
      token: generateInviteToken(),
      permissions,
      invitedBy: req.user._id,
      expiresAt: new Date(Date.now() + INVITE_TTL_MS),
    });

    const inviteLink = `${process.env.CLIENT_URL || "http://localhost:5173"}/accept-invite/${invitation.token}`;
    // Mock email: log instead of sending
    console.log(`\n[MOCK EMAIL] Invitation for ${email}: ${inviteLink}\n`);

    res.status(201).json({
      message: "Invitation created (email is mocked — share the link below)",
      invitation: {
        id: invitation._id,
        email: invitation.email,
        permissions: invitation.permissions,
        status: invitation.status,
        expiresAt: invitation.expiresAt,
        inviteLink,
      },
    });
  } catch (err) {
    console.error("inviteMember:", err);
    res.status(500).json({ message: "Could not create invitation" });
  }
};

// GET /api/team
export const getTeam = async (req, res) => {
  try {
    if (!requireOwner(req, res)) return;
    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const [members, invitations] = await Promise.all([
      User.find({ accountType: "member", ownerAccount: req.user._id }).select(
        "name email permissions createdAt"
      ),
      Invitation.find({ invitedBy: req.user._id }).sort({ createdAt: -1 }),
    ]);
    res.json({
      members,
      invitations: invitations.map((inv) => ({
        id: inv._id,
        email: inv.email,
        permissions: inv.permissions,
        status: inv.isUsable() ? "pending" : inv.status === "pending" ? "expired" : inv.status,
        expiresAt: inv.expiresAt,
        inviteLink: inv.isUsable() ? `${clientUrl}/accept-invite/${inv.token}` : null,
      })),
    });
  } catch (err) {
    console.error("getTeam:", err);
    res.status(500).json({ message: "Could not load team" });
  }
};

// DELETE /api/team/invite/:id
export const revokeInvite = async (req, res) => {
  try {
    if (!requireOwner(req, res)) return;
    const invitation = await Invitation.findOne({
      _id: req.params.id,
      invitedBy: req.user._id,
    });
    if (!invitation) return res.status(404).json({ message: "Invitation not found" });
    if (invitation.status === "accepted") {
      return res.status(400).json({ message: "This invitation was already accepted" });
    }
    invitation.status = "revoked";
    await invitation.save();
    res.json({ message: "Invitation revoked" });
  } catch (err) {
    console.error("revokeInvite:", err);
    res.status(500).json({ message: "Could not revoke invitation" });
  }
};

// PATCH /api/team/members/:id
export const updateMemberPermissions = async (req, res) => {
  try {
    if (!requireOwner(req, res)) return;
    const { permissions } = req.body;
    if (!Array.isArray(permissions) || permissions.some((p) => !PERMISSIONS.includes(p))) {
      return res.status(400).json({ message: "Invalid permissions" });
    }
    const member = await User.findOneAndUpdate(
      { _id: req.params.id, accountType: "member", ownerAccount: req.user._id },
      { permissions },
      { new: true }
    ).select("name email permissions");
    if (!member) return res.status(404).json({ message: "Member not found" });
    res.json({ message: "Permissions updated", member });
  } catch (err) {
    console.error("updateMemberPermissions:", err);
    res.status(500).json({ message: "Could not update permissions" });
  }
};

// DELETE /api/team/members/:id
export const removeMember = async (req, res) => {
  try {
    if (!requireOwner(req, res)) return;
    const member = await User.findOneAndDelete({
      _id: req.params.id,
      accountType: "member",
      ownerAccount: req.user._id,
    });
    if (!member) return res.status(404).json({ message: "Member not found" });
    res.json({ message: "Member removed" });
  } catch (err) {
    console.error("removeMember:", err);
    res.status(500).json({ message: "Could not remove member" });
  }
};

// GET /api/team/invite-info/:token  (public — accept page preview)
export const getInviteInfo = async (req, res) => {
  try {
    const invitation = await Invitation.findOne({ token: req.params.token }).populate(
      "invitedBy",
      "name accountId"
    );
    if (!invitation || !invitation.isUsable()) {
      return res.status(404).json({ message: "This invitation is invalid, expired, or was revoked" });
    }
    res.json({
      email: invitation.email,
      permissions: invitation.permissions,
      inviterName: invitation.invitedBy?.name,
      accountId: invitation.invitedBy?.accountId,
    });
  } catch (err) {
    console.error("getInviteInfo:", err);
    res.status(500).json({ message: "Could not load invitation" });
  }
};

// POST /api/team/accept/:token  (public — sets password, creates member, logs in)
export const acceptInvite = async (req, res) => {
  try {
    const { name, password } = req.body;
    if (!name || !password) {
      return res.status(400).json({ message: "Name and password are required" });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const invitation = await Invitation.findOne({ token: req.params.token }).populate(
      "invitedBy",
      "name accountId"
    );
    if (!invitation || !invitation.isUsable()) {
      return res.status(404).json({ message: "This invitation is invalid, expired, or was revoked" });
    }

    const member = await User.create({
      name,
      email: invitation.email,
      password,
      authProvider: "local",
      accountType: "member",
      ownerAccount: invitation.invitedBy._id,
      permissions: invitation.permissions,
      role: "user",
    });

    invitation.status = "accepted";
    await invitation.save();

    await setAuthCookie(res, member._id);
    res.status(201).json({
      user: member.toSafeJSON(),
      ownerInfo: {
        name: invitation.invitedBy.name,
        accountId: invitation.invitedBy.accountId,
      },
      message: `You've joined ${invitation.invitedBy.name}'s account. Use Account ID ${invitation.invitedBy.accountId} for future member logins.`,
    });
  } catch (err) {
    console.error("acceptInvite:", err);
    res.status(500).json({ message: "Could not accept invitation" });
  }
};
