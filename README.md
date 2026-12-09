# Auth Simplified

A full-stack MERN demo covering **authentication** (email/password, mobile OTP, Google) and **authorization** (platform roles + AWS-IAM-style member accounts with granular permissions).

## Screenshots

| Log in | Dashboard |
|:---:|:---:|
| <img src="image1.png" width="420" alt="Login card with Email, Mobile OTP, Google and Member sign-in tabs"> | <img src="image2.png" width="420" alt="Dashboard with feature cards; Editor and Admin panels locked"> |

| Team & invitations | Upgrade role |
|:---:|:---:|
| <img src="image3.png" width="420" alt="Team page with account ID, invite form and pending invitations"> | <img src="image4.png" width="420" alt="Upgrade page with Editor and Admin plans"> |

## Stack

- **Backend:** Node.js, Express, MongoDB (Mongoose), JWT (`jose`) in an httpOnly cookie, bcrypt password hashing
- **Frontend:** React 18 (Vite), React Router v6, `@react-oauth/google`

## Running it

### Option 1: Run locally

Prereqs: Node 18+, MongoDB running locally (or an Atlas URI).

```bash
# backend (repo root)
cp .env.example .env        # fill in values (MONGO_URI, JWT_SECRET at minimum)
npm install
npm run dev                 # http://localhost:3000 (or npm start without auto-reload)

# frontend (second terminal)
cd frontend
cp .env.example .env        # optional — only needed for Google sign-in
npm install
npm run dev                 # http://localhost:5173 (proxies /api to :3000)
```

### Option 2: Run with Docker

This starts MongoDB, the API and the React app together, with nothing else to install:

```bash
docker compose up --build
```

- App: [http://localhost:5173](http://localhost:5173)
- API: [http://localhost:3000](http://localhost:3000)

OTP codes and invite links are printed in the backend logs (`docker compose logs -f backend`). For Google sign-in, set `GOOGLE_CLIENT_ID` in a `.env` file next to `docker-compose.yml` before starting. Stop everything with `docker compose down` (add `-v` to also delete the database).

### Google sign-in setup (optional)

1. [Google Cloud Console](https://console.cloud.google.com/) → APIs & Services → Credentials → **Create OAuth client ID** (Web application).
2. Add `http://localhost:5173` to *Authorized JavaScript origins*.
3. Put the client ID in **both** `.env` files (`GOOGLE_CLIENT_ID` backend, `VITE_GOOGLE_CLIENT_ID` frontend).

Without it, everything else still works — the Google tab just shows setup instructions.

## Testing each flow

| Flow | How |
|---|---|
| **Email/password** | Sign up on `/signup` → you become an account **owner** with a 12-digit Account ID (shown in navbar). |
| **Mobile OTP** | Login → *Mobile OTP* tab → enter a 10-digit number → the OTP is **printed in the backend console** (SMS is mocked) → enter it. First login creates the account. |
| **Google** | Login → *Google* tab (needs client ID setup above). |
| **Provider conflict** | Sign up with email X via Google, then try email/password login with X → you get *"This email is registered via Google Sign-In. Please continue with Google."* (and the equivalent for every other mismatch). |
| **Invite a member (IAM-style)** | Dashboard → *Team & Invitations* → enter email + tick permissions → **invite link is printed in the backend console and shown in the UI** (email is mocked). Open the link (e.g. in an incognito window), set name + password. |
| **Member login** | Login → *Member sign-in* tab → owner's Account ID + member email + password. |
| **Permission enforcement** | As a member, click a card you weren't granted (e.g. Billing) → backend returns 403 and the page shows the block message. Locked cards are marked 🔒 on the dashboard. |
| **Role enforcement** | New signups have role `user`. Promote one to test Editor/Admin panels (below). |

### Promoting a user to editor/admin

Dashboard → **Upgrade Role** → pick the Editor ($9) or Admin ($19) plan and pay with the dummy checkout (no real payments):

- `4242 4242 4242 4242` — always succeeds (any future expiry, any 3-digit CVV)
- `4000 0000 0000 0002` — always declines, to demo the failure path

The mock payment receipt is logged to the backend console. Owners only — members can't hold platform roles.

Alternatively, set it directly in the DB:

```bash
# in mongosh
use auth-simplified
db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })   # or "editor"
```

## How authorization works

Two independent axes, both enforced in backend middleware **and** frontend route guards:

- **Roles** (`user` / `editor` / `admin`) — platform-level, owners only. Guarded by `checkRole(...)` on `/api/protected/editor` and `/api/protected/admin`.
- **Permissions** (`view-reports`, `manage-tasks`, `billing`) — account-level. Owners implicitly hold all permissions for their account; members only what they were granted. Guarded by `checkPermission(...)`.

Members (`accountType: "member"`) belong to an owner's account (`ownerAccount` ref), log in with the owner's Account ID (like AWS IAM sign-in), and can be edited/removed on the Team page. Invitations expire after 48h, are single-use, and can be revoked while pending.

Frontend guards render an explicit **Unauthorized** page (no silent redirects); backend guards return 401/403 JSON with a human-readable `message`, which pages surface directly.
