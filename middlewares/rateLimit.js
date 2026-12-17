import rateLimit from "express-rate-limit";

/* =========================================================
   RATE LIMITS — SEJ Ayurveda backend
   Needs app.set("trust proxy", 1) in server.js (Render runs
   behind a proxy) so the real client IP is limited, not the
   proxy IP.
========================================================= */

/* All API traffic: 300 requests per 15 minutes per IP. */
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests, please try again later."
  }
});

/* Login endpoints: 10 attempts per 15 minutes per IP.
   Applied to /api/auth and /api/admin in server.js. */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts, please try again later."
  }
});

/* Public lead form (chatbot): 30 leads per hour per IP. */
export const leadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests, please try again later."
  }
});
