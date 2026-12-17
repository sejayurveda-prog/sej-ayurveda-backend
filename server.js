import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";

dotenv.config();

import ENV from "./config/env.js";
import { generalLimiter, authLimiter } from "./middlewares/rateLimit.js";

import authRoutes from "./routes/auth.routes.js";
import kitRoutes from "./routes/kit.routes.js";
import orderRoutes from "./routes/order.routes.js";
import consultationRoutes from "./routes/consultation.routes.js";
import reviewRoutes from "./routes/review.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import chatbotRoutes from "./routes/chatbot.routes.js";

const app = express();

/* Render sits behind a proxy — needed so rate-limit sees the
   real client IP instead of the proxy IP. */
app.set("trust proxy", 1);

/* ==============================
   SECURITY HEADERS
============================== */
app.use(helmet());

/* ==============================
   CORS — allowlist only (was: origin "*")
   Add more origins via CORS_ALLOWED_ORIGINS (comma separated) or
   FRONTEND_URL. The admin panel, if hosted on its own domain,
   must be added here or its API calls will be blocked.
============================== */
const allowedOrigins = [
  "https://sejayurveda.in",
  "https://www.sejayurveda.in",
  ...(ENV.FRONTEND_URL && ENV.FRONTEND_URL !== "*"
    ? [ENV.FRONTEND_URL]
    : []),
  ...(ENV.CORS_ALLOWED_ORIGINS || []),
  // Local development only — never in production.
  ...(ENV.NODE_ENV !== "production"
    ? [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://localhost:5500",
        "http://127.0.0.1:5500"
      ]
    : [])
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server-to-server / curl / mobile apps with no Origin header.
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);

app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true }));

/* ==============================
   RATE LIMITS
============================== */
app.use(generalLimiter);

/* ==============================
   HEALTH CHECK
============================== */
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "SEJ Ayurveda Backend is running"
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "API working fine"
  });
});

/* ==============================
   ROUTES
============================== */
// Stricter limit on login endpoints (brute-force protection).
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/admin", authLimiter, adminRoutes);
app.use("/api/kits", kitRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/consultation", consultationRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/chatbot", chatbotRoutes);

/* ==============================
   404 HANDLER
============================== */
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found"
  });
});

/* ==============================
   GLOBAL ERROR HANDLER
   Never leak internal error messages to the client — log them
   server-side and return a generic message instead.
============================== */
app.use((err, req, res, next) => {
  console.error("Error:", err.message || err);
  const status =
    err.status && err.status >= 400 && err.status < 500 ? err.status : 500;
  res.status(status).json({
    success: false,
    message:
      status === 500 ? "Internal Server Error" : err.message || "Request failed"
  });
});

/* ==============================
   SERVER START
============================== */
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`SEJ Ayurveda Backend running on port ${PORT}`);
});
