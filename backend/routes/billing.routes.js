import { Router } from "express";
import { verifyToken } from "../middleware/verifyToken.js";
import { upgradeRole } from "../controllers/billing.controller.js";

const router = Router();

router.post("/upgrade", verifyToken, upgradeRole);

export default router;
