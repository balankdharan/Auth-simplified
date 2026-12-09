import { SignJWT, jwtVerify } from "jose";

const COOKIE_NAME = "token";

const secretKey = () => new TextEncoder().encode(process.env.JWT_SECRET);

export const setAuthCookie = async (res, userId) => {
  const token = await new SignJWT({ userId: String(userId) })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secretKey());
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  return token;
};

export const verifyAuthToken = async (token) => {
  const { payload } = await jwtVerify(token, secretKey());
  return payload; // { userId, iat, exp }
};

export const clearAuthCookie = (res) => {
  res.clearCookie(COOKIE_NAME);
};

export { COOKIE_NAME };
