import crypto from "crypto";
import User from "../models/User.js";

// AWS-style short numeric account id (12 digits), retried on collision.
export const generateAccountId = async () => {
  for (let i = 0; i < 5; i++) {
    const id = String(crypto.randomInt(1e11, 1e12 - 1));
    const exists = await User.exists({ accountId: id });
    if (!exists) return id;
  }
  throw new Error("Could not generate a unique account id");
};

export const generateInviteToken = () => crypto.randomBytes(32).toString("hex");
