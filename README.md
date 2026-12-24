# SARKAR SUNO AI — Smart City Accountability System

> **"Photo kheecho. Shikayat bhejo. Dekho kaam hua ya nahi."**
> *Don't just report problems. Verify their solutions.*

Built for the **Saylani Hackathon** proposal using **Node.js + TypeScript + Express** and the **Gemini API** (`@google/genai`, `gemini-helium` multimodal vision via the Interactions API).

## Screens & Features

### Citizen App (`/citizen`) — Crisp White Default + Dark Mode Toggle
1. **Home** — `SARKAR SUNO` heading, 4 large category buttons (**Kachra**, **Paani / Gutter**, **Street Light**, **Road Tooti Hai**), summary stats, simple 4-step workflow, and interactive **Karachi Complaint Map + Public Heatmap** (zero personal phone numbers exposed).
2. **Shikayat Karo** — Camera/gallery photo upload, **Gemini AI auto-fill** (category, description, urgency, confidence, department), manual correction for every field, GPS button + Karachi area selector, **nearby duplicate detection**, private citizen contact, and unique `#ID` confirmation.
3. **Meri Shikayat** — Search/filter by ID or status, side-by-side **Before / After photos**, **Gemini AI photo comparison summary**, full status timeline, and **Confirm (Kaam Ho Gaya)** / **Reopen (Dobara Kholo)** actions.

### Protected Officer Dashboard (`/officer`)
- Separate authority-only route; the demonstration complaint data/workflow is retained.
- Queue table with filters, admin map + heatmap, officer assignment, final priority decision, status updates (`Pending` → `In Progress` → `Resolved` → `Verified` / `Reopened`), resolution photo upload, and **AI Before/After Comparison**.

### Light / Dark Mode
- Defaults to clean **White Background (Light Mode)**.
- Toggle anytime via the **🌙 Dark / ☀️ Light** button in the top bar (saved in `localStorage` and synced across `/citizen` and `/officer`).

## Quick Start

1. **Dependencies** are already installed (`npm.cmd install` if setting up fresh).
2. **Supabase & Gemini AI Keys**: Copy `.env.example` to `.env`:
   - `SUPABASE_URL`: `https://jgzmtjzuwykcjeyivejl.supabase.co` (pre-filled in `.env.example` for project **`sarkar-suno-ai`**)
   - `SUPABASE_SERVICE_ROLE_KEY`: Paste your backend secret/service_role key from **Supabase Dashboard → Project Settings → API Keys**
   - `GEMINI_API_KEY`: Paste your key from [Google AI Studio](https://aistudio.google.com/apikey) (`gemini-helium` works on both free and paid tiers)
   - Database schema & Storage bucket SQL is saved in [supabase/schema.sql](supabase/schema.sql) (already applied to `sarkar-suno-ai`).
   - All keys stay strictly on the backend — never exposed to the browser.
   - If `SUPABASE_*` env vars aren't set yet, the server falls back cleanly to local `storage/complaints.json`.
3. **Run the server**:
   ```powershell
   npm.cmd run dev
   ```
   Or production build:
   ```powershell
   npm.cmd run build
   npm.cmd start
   ```
4. **Open**:
   - Citizen / Authority role-selection portal: [http://localhost:3000](http://localhost:3000)
   - Existing citizen complaint app: [http://localhost:3000/citizen](http://localhost:3000/citizen)
   - Officer Dashboard (Approved Authority): [http://localhost:3000/officer](http://localhost:3000/officer)

## Citizen account portal (five languages)

The root route (`/`) shows distinct Citizen and Authority choices to unauthenticated users. Citizen login (`/citizen-login`) redirects to the existing citizen app (`/citizen`); Authority login (`/authority-login`) redirects to the existing officer dashboard (`/officer`) only for a verified approved officer. Citizen signup, Forgot Password and email-link Password Reset remain available. Authority accounts cannot self-register through the portal. The citizen account dashboard remains available at `/dashboard`. The language control works for English, Urdu, Roman Urdu, Pashto and Sindhi with right-to-left layout in the three relevant scripts, and remembers the setting locally. The new dashboard links to the existing report, tracking and public map screens. Existing complaint forms and officer demo remain available; they retain their original mixed-language copy.

To enable live authentication, **keep your existing private `.env`**; add one of these keys (from Supabase dashboard → Project Settings → API Keys):

```dotenv
SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
# Or SUPABASE_ANON_KEY=your_legacy_anon_key
# Set for deployed apps; defaults to http://localhost:<PORT> locally
AUTH_PUBLIC_ORIGIN=http://localhost:3000
```

Use only the public/publishable/anon key for citizen auth. `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_SECRET_KEY` remain separate, backend-only credentials for complaint storage. Do not overwrite your Gemini key or expose your private `.env`. Enable the Email auth provider in Supabase and add `http://localhost:3000/auth/callback` (or your deployed HTTPS origin plus `/auth/callback`) to Authentication → URL Configuration → Redirect URLs. Use Supabase's standard confirmation and recovery email links. Email verification depends on your project's settings and email delivery.

Without the public auth key, the account form clearly shows that the server needs configuration and remains disabled; the original public complaint map stays available. No demo sign-in or fake password reset is offered. Citizen account records and password handling use Supabase Auth. The Express process keeps user access/refresh sessions in memory and sets a random, HttpOnly, SameSite cookie (Secure for HTTPS); a server restart requires another sign-in. Production deployments should use a shared session store, HTTPS, appropriate proxy configuration and robust rate limiting. Both `/officer` (including direct `/officer.html` paths) and `/api/admin/*` are protected server-side. The original public citizen complaint and public map workflows remain available.

### Approving an Authority account

Only a trusted Supabase project administrator sets `app_metadata.role` to the exact value `authority` for an existing authenticated officer account. In an administrator-only server tool, use the Supabase Auth Admin API `updateUserById(officerUserId, { app_metadata: { role: "authority" } })`. Never expose a service-role key or an admin endpoint to citizens; the portal intentionally offers no self-service authority signup. `user_metadata` and the login-page role selection are not proof of authority. The officer route and admin API verify the session with Supabase and check trusted `app_metadata.role` on every request. Removing the trusted role revokes access on subsequent requests. Do not grant authority based solely on an account's displayed name or email.

### Verification

```bash
npm run build
node tests/auth-smoke.mjs
# Optional browser UI tests, see tests/auth-smoke.mjs for Playwright prerequisite
node tests/auth-smoke.mjs --browser
```

The smoke test starts an isolated local mock Supabase Auth service; it proves both role login destinations, denial to citizens (even with spoofed user metadata), unauthorized/recovery session denial, protected admin endpoints and existing auth flows. It does not create real accounts, change remote data, or send actual emails. Check live signup, confirmation and password reset with a test account after configuring your own key and email redirect settings.
