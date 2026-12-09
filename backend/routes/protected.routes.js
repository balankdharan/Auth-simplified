import { Router } from "express";
import { verifyToken } from "../middleware/verifyToken.js";
import { checkRole } from "../middleware/checkRole.js";
import { checkPermission } from "../middleware/checkPermission.js";

const router = Router();

router.use(verifyToken);

// Any authenticated user
router.get("/profile", (req, res) => {
  res.json({
    message: `Welcome, ${req.user.name}! Any logged-in user (or member) can see this.`,
  });
});

// Platform-role guarded (owners with elevated roles)
router.get("/editor", checkRole("editor", "admin"), (req, res) => {
  res.json({
    message: "Editor Panel data: draft posts, pending reviews, content queue.",
  });
});

router.get("/admin", checkRole("admin"), (req, res) => {
  res.json({
    message: "Admin Panel data: user list, system settings, audit logs.",
  });
});

// Account-permission guarded (owners implicitly, members if granted)
router.get("/reports", checkPermission("view-reports"), (req, res) => {
  res.json({
    message: "Reports: monthly revenue up 12%, 342 active users, 18 new signups this week.",
  });
});

router.get("/tasks", checkPermission("manage-tasks"), (req, res) => {
  res.json({
    message: "Tasks: 4 open tickets, 2 in review, next release scheduled Friday.",
  });
});

router.get("/billing", checkPermission("billing"), (req, res) => {
  res.json({
    message: "Billing: current plan Pro, next invoice $49 on the 1st, payment method •••• 4242.",
  });
});

export default router;
