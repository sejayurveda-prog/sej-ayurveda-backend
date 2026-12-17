# SEJ Ayurveda — Backend

Node.js + Express API for sejayurveda.in. Data is stored in Google Sheets
(Orders, Consultations, Reviews, Kits, ChatbotLeads tabs). Payments via Razorpay.

## Run locally

```bash
cp .env.example .env   # fill in the values, see below
npm install
npm run dev            # or: npm start
```

Health check: `GET /api/health` → `{ "success": true }`

## Required environment variables (Render → Environment)

| Variable | Why |
|---|---|
| `JWT_SECRET` | **Required in production** — the server refuses to boot without it. Generate: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Single admin login. Without these, admin login returns 500. |
| `GOOGLE_CLIENT_EMAIL`, `GOOGLE_PRIVATE_KEY`, `GOOGLE_SHEET_ID` | Google Sheets access (the "database"). |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Payments. Without these, order/consultation creation fails with "Razorpay not configured". |
| `MAIL_USER`, `MAIL_PASS` | Gmail SMTP for test mail. |

Optional: `ADMIN_PASSWORD_HASH` (SHA-256 hex of the password) is used instead of
`ADMIN_PASSWORD` when set. `FRONTEND_URL` / `CORS_ALLOWED_ORIGINS` add extra
CORS origins — `https://sejayurveda.in` and `https://www.sejayurveda.in` are
always allowed.

## Google Sheet tabs (exact names, first row = headers)

- `Orders`: OrderID, Name, Phone, KitName, TotalAmount, PaidAmount, DueAmount,
  PaymentType, PaymentStatus, Address, Status, CreatedAt (+ TransactionId)
- `Consultations`: id, Name, Phone, Email, ConsultationType, Problem, Amount,
  PaymentStatus, TransactionId, ScheduledDateTime, Status, CreatedAt
- `Reviews`: id, Name, Phone, Rating, Review, Approved, CreatedAt
- `Kits`: id, name, slug, price, description, status, createdAt
- `ChatbotLeads`: id, Name, Phone, Problem, Duration, CreatedAt

## API (base: `https://sej-ayurveda-backend.onrender.com/api`)

Public: `POST /consultation` (create, audio/video), `POST /consultation/verify-payment`,
`GET /consultation/user/:phone`, `POST /orders`, `POST /orders/verify-payment`,
`GET /orders/user/:phone`, `GET /kits`, `GET /kits/:slug`, `POST /reviews`,
`GET /reviews`, `POST /chatbot/lead` (website chatbot lead form).

Admin (header `Authorization: Bearer <token>` from `POST /api/auth/login` or
`POST /api/admin/login`): `GET /admin/dashboard`, `GET /admin/orders/recent`,
`GET /admin/consultations/recent`, `GET /admin/reviews/pending`,
`PUT /admin/consultations/:id/schedule`, `GET/POST/PUT/DELETE /admin/kits`,
`GET /admin/settings` (read-only), `GET /admin/test-mail`,
`GET /consultation`, `PUT /consultation/:id/status`, `GET /orders`,
`PUT /orders/:id/status`, `GET /reviews/all`, `PUT /reviews/:id/approve`,
`DELETE /reviews/:id`, `POST/PUT/DELETE /kits`.

## What was fixed (Dec 2026, branch `sej-fix-dec2026`)

- **CORS `*` → allowlist**: only sejayurveda.in / www (+ env-configured origins,
  localhost in dev). Any other site can no longer call the API from a browser.
- **Helmet security headers + rate limits**: 300 req/15 min general, 10 login
  attempts/15 min, 30 chatbot leads/hour.
- **Hardcoded JWT fallback removed**: the old default secret was visible in the
  public repo, so anyone could forge admin tokens. Production now refuses to
  boot without `JWT_SECRET`. **Before merging, set `JWT_SECRET` in Render.**
- **Duplicate admin auth unified**: two `protectAdmin` middlewares (one checked
  role, one checked email) and two `adminLogin` copies (different response
  shapes) are now one implementation. Also fixes `/api/auth/login`, which
  always returned 401 because `ENV.ADMIN_EMAIL` did not exist.
- **Missing dependencies added**: `uuid` and `nodemailer` were imported but not
  in `package.json`. `uuid` is replaced by Node's built-in `crypto.randomUUID()`;
  `nodemailer`, `helmet`, `express-rate-limit` are now declared.
- **Validation**: Indian mobile (10 digits, 6–9 start), rating 1–5, positive
  amounts, enum allowlists for statuses/payment types, slug format. Kit updates
  accept only whitelisted fields.
- **Orders sheet bug**: `updateRowById` always looked for an `id` header, but
  the Orders sheet uses `OrderID` — every order payment-verify and status
  update failed. It now takes the ID column as a parameter.
- **Chatbot leads were lost**: the website chatbot posted to
  `POST /api/chatbot/lead`, which did not exist (404) while telling the user
  "Our team will contact you shortly". The route now exists and saves to the
  `ChatbotLeads` sheet tab (create the tab — see above).
- **Public mail-spam hole removed**: `GET /api/admin/test-mail-public` let
  anyone trigger mail sends. Test mail is admin-only now. Also fixed the missing
  `sendMail` import that crashed `test-mail`.
- **Admin panel routes added**: `GET/POST/PUT/DELETE /api/admin/kits` (the panel
  called them, backend 404'd) and read-only `GET /api/admin/settings`.
- **Error messages no longer leak internals** to clients (logged server-side).
- **JWT expiry 7 days → 12 hours.**

## Known limitations (not fixed here — need Sumit's decision)

- **Google Sheets is the database.** It works at current volume but has no
  transactions, no real indexes, and concurrent writes can clash. A real
  database (Postgres/MongoDB) is the proper fix when order volume grows.
- **Render free tier sleeps**: first request after idle can take ~20+ seconds
  (cold start). A paid instance or an external uptime ping keeps it warm.
- **Price mismatch — confirm before showing prices on the site**: code says
  consultation audio ₹300 / video ₹500 and order advance ₹150, but real
  business so far is ORD-001 total ₹1,500 with ₹100 advance, and a 1-month
  kit quoted at ₹1,699. Prices in code were NOT changed.
- **Admin token lives in `localStorage`** in the admin panel (XSS risk).
  Proper fix is HttpOnly cookies — that needs a panel + backend change
  together, so it is a follow-up, not done here.
- **JWTs cannot be revoked** (logout only clears the panel's copy). Tokens
  stay valid until expiry (12h).
- **No tests yet.** Add at least a boot test + validation tests before the
  next big change.
