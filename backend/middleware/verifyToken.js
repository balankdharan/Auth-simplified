import User from "../models/User.js";
import { COOKIE_NAME, verifyAuthToken } from "../utils/generateToken.js";

// Loads the full user on each request so role/permission changes (or member
// removal) take effect immediately instead of living on in an old token.
export const verifyToken = async (req, res, next) => {
  try {
    const token = req.cookies[COOKIE_NAME];
    if (!token) {
      return res.status(401).json({ message: "Not logged in" });
    }
    const { userId } = await verifyAuthToken(token);
    const user = await User.findById(userId);
    if (!user) {
      return res.status(401).json({ message: "Account no longer exists" });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: "Session expired. Please log in again" });
  }
};
