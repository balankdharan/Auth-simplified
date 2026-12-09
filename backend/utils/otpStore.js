// In-memory OTP store (mock SMS). Fine for a demo; swap for Redis + a real
// SMS provider in production.
const store = new Map(); // mobile -> { otp, expiresAt, attempts }

const OTP_TTL_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export const issueOtp = (mobile) => {
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  store.set(mobile, { otp, expiresAt: Date.now() + OTP_TTL_MS, attempts: 0 });
  // Mock SMS: log instead of sending
  console.log(`\n[MOCK SMS] OTP for ${mobile}: ${otp} (valid 5 minutes)\n`);
  return otp;
};

export const verifyOtp = (mobile, otp) => {
  const entry = store.get(mobile);
  if (!entry) return { ok: false, reason: "No OTP requested for this number" };
  if (Date.now() > entry.expiresAt) {
    store.delete(mobile);
    return { ok: false, reason: "OTP expired. Please request a new one" };
  }
  entry.attempts += 1;
  if (entry.attempts > MAX_ATTEMPTS) {
    store.delete(mobile);
    return { ok: false, reason: "Too many attempts. Please request a new OTP" };
  }
  if (entry.otp !== otp) return { ok: false, reason: "Incorrect OTP" };
  store.delete(mobile);
  return { ok: true };
};
