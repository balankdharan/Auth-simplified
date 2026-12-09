import { Router } from "express";
import {
  signup,
  login,
  requestOtp,
  verifyOtpLogin,
  googleAuth,
  memberLogin,
  me,
  logout,
  updateProfile,
  setPassword,
  requestProfileMobileOtp,
  verifyProfileMobileOtp,
} from "../controllers/auth.controller.js";
import { verifyToken } from "../middleware/verifyToken.js";

const router = Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/otp/request", requestOtp);
router.post("/otp/verify", verifyOtpLogin);
router.post("/google", googleAuth);
router.post("/member-login", memberLogin);
router.get("/me", verifyToken, me);
router.post("/logout", logout);

router.patch("/profile", verifyToken, updateProfile);
router.post("/profile/password", verifyToken, setPassword);
router.post("/profile/mobile/request-otp", verifyToken, requestProfileMobileOtp);
router.post("/profile/mobile/verify-otp", verifyToken, verifyProfileMobileOtp);

export default router;
