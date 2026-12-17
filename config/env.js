import dotenv from "dotenv";

/*
  Load environment variables
  Single source of truth for config
*/
dotenv.config();

/* ============================================================
   JWT SECRET — no hardcoded fallback any more.
   Before this fix the code fell back to a secret that was
   visible in the public repo, so anyone could forge admin
   tokens. In production the server now refuses to boot
   without JWT_SECRET set in the environment (Render dashboard
   -> Environment). In development a clearly-labelled dev
   secret is used and a warning is printed.
   ============================================================ */
if (!process.env.JWT_SECRET) {
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "JWT_SECRET is not set. Set it in the Render environment variables before deploying."
    );
  }
  console.warn(
    "WARNING: JWT_SECRET is not set — using a dev-only secret. Never use this in production."
  );
}

if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
  console.warn(
    "WARNING: ADMIN_EMAIL / ADMIN_PASSWORD are not set — admin login will not work until they are set in the environment."
  );
}

/* ===============================
   ENV CONFIG OBJECT
================================ */
const ENV = {
  /* ===============================
     APP
  ================================ */
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: process.env.PORT || 5000,

  /* ===============================
     FRONTEND / CORS
     FRONTEND_URL is one extra allowed origin. Use
     CORS_ALLOWED_ORIGINS (comma separated) for more, e.g. the
     admin-panel domain if it is hosted separately.
  ================================ */
  FRONTEND_URL: process.env.FRONTEND_URL || "",
  CORS_ALLOWED_ORIGINS: process.env.CORS_ALLOWED_ORIGINS
    ? process.env.CORS_ALLOWED_ORIGINS.split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [],

  /* ===============================
     GOOGLE SHEET (DATABASE)
  ================================ */
  GOOGLE_PROJECT_ID: process.env.GOOGLE_PROJECT_ID || "",
  GOOGLE_CLIENT_EMAIL: process.env.GOOGLE_CLIENT_EMAIL || "",
  GOOGLE_PRIVATE_KEY: process.env.GOOGLE_PRIVATE_KEY
    ? process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, "\n")
    : "",
  GOOGLE_SHEET_ID: process.env.GOOGLE_SHEET_ID || "",

  /* ===============================
     AUTH / ADMIN
     NOTE: ADMIN_EMAIL / ADMIN_PASSWORD were used by the
     controllers but were never defined here before — that is
     why POST /api/auth/login always returned 401.
     Optional: set ADMIN_PASSWORD_HASH (SHA-256 hex of the
     password, see utils/hash.js) instead of keeping the plain
     password in the environment. If it is set, it is used.
  ================================ */
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || "",
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || "",
  ADMIN_PASSWORD_HASH: process.env.ADMIN_PASSWORD_HASH || "",
  JWT_SECRET: process.env.JWT_SECRET || "dev-only-insecure-secret-change-me",
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "12h",

  /* ===============================
     MAIL (Gmail SMTP, used by mail.service.js)
  ================================ */
  MAIL_USER: process.env.MAIL_USER || "",
  MAIL_PASS: process.env.MAIL_PASS || "",

  /* ===============================
     PAYMENT (RAZORPAY)
  ================================ */
  RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID || "",
  RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET || "",

  /* ===============================
     BUSINESS RULES (LOCKED — do not change without Sumit)
     TODO(Sumit — price mismatch, 2026-12-17):
     Code says consultation audio 300 / video 500 and order
     advance 150, but real business so far is different —
     ORD-001 total 1500 with 100 advance received, and a
     1-month kit quoted at 1699. Confirm the correct figures
     before showing any price on the website.
  ================================ */
  CONSULTATION_PRICES: {
    audio: 300,
    video: 500
  },

  ORDER_ADVANCE_AMOUNT: 150,

  /* Public contact — used by /api/admin/settings and the site. */
  WHATSAPP_NUMBER: "919870317940"
};

export default ENV;
