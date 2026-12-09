// Dummy payment upgrade — no real payment provider. Validates a fake card,
// "charges" it, and upgrades the owner's platform role.

const PLANS = {
  editor: { role: "editor", price: 9 },
  admin: { role: "admin", price: 19 },
};

// Card that always declines, for demoing the failure path (Stripe-style)
const DECLINE_CARD = "4000000000000002";

const validateCard = ({ cardName, cardNumber, expiry, cvv }) => {
  const number = (cardNumber || "").replace(/[\s-]/g, "");
  if (!cardName?.trim()) return "Cardholder name is required";
  if (!/^\d{16}$/.test(number)) return "Card number must be 16 digits";
  if (!/^\d{3}$/.test(cvv || "")) return "CVV must be 3 digits";
  const match = /^(\d{2})\/(\d{2})$/.exec(expiry || "");
  if (!match) return "Expiry must be in MM/YY format";
  const [, mm, yy] = match;
  if (Number(mm) < 1 || Number(mm) > 12) return "Expiry month is invalid";
  const expires = new Date(2000 + Number(yy), Number(mm), 0, 23, 59, 59);
  if (expires < new Date()) return "This card has expired";
  return null;
};

// POST /api/billing/upgrade
export const upgradeRole = async (req, res) => {
  try {
    if (req.user.accountType !== "owner") {
      return res.status(403).json({
        message: "Only account owners can upgrade a plan. Ask your account owner.",
      });
    }

    const { plan } = req.body;
    const target = PLANS[plan];
    if (!target) {
      return res.status(400).json({ message: "Choose a valid plan (editor or admin)" });
    }
    if (req.user.role === target.role) {
      return res.status(400).json({ message: `You already have the ${target.role} role` });
    }
    if (req.user.role === "admin") {
      return res.status(400).json({ message: "You already have admin — the highest role" });
    }

    const cardError = validateCard(req.body);
    if (cardError) {
      return res.status(400).json({ message: cardError });
    }

    const number = req.body.cardNumber.replace(/[\s-]/g, "");
    if (number === DECLINE_CARD) {
      return res.status(402).json({
        message: "Your card was declined (this test card always declines). Try 4242 4242 4242 4242.",
      });
    }

    // "Payment" succeeded — mock receipt in the console, like the OTP/emails
    console.log(
      `\n[MOCK PAYMENT] Charged $${target.price} to card ending ${number.slice(-4)} — ${req.user.email || req.user.mobile} upgraded to ${target.role}\n`
    );

    req.user.role = target.role;
    await req.user.save();

    res.json({
      message: `Payment successful — you're now ${target.role === "admin" ? "an admin" : "an editor"}! 🎉`,
      user: req.user.toSafeJSON(),
    });
  } catch (err) {
    console.error("upgradeRole:", err);
    res.status(500).json({ message: "Something went wrong processing the payment" });
  }
};
