import { Router } from "express";
import {
  inviteMember,
  getTeam,
  revokeInvite,
  updateMemberPermissions,
  removeMember,
  getInviteInfo,
  acceptInvite,
} from "../controllers/team.controller.js";
import { verifyToken } from "../middleware/verifyToken.js";

const router = Router();

// public (invite acceptance flow)
router.get("/invite-info/:token", getInviteInfo);
router.post("/accept/:token", acceptInvite);

// owner-only (enforced in controller)
router.use(verifyToken);
router.get("/", getTeam);
router.post("/invite", inviteMember);
router.delete("/invite/:id", revokeInvite);
router.patch("/members/:id", updateMemberPermissions);
router.delete("/members/:id", removeMember);

export default router;
