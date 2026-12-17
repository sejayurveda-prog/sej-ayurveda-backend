import jwt from "jsonwebtoken";
import ENV from "../config/env.js";
import { compareHash } from "../utils/hash.js";

/* =========================================================
   ADMIN LOGIN — single implementation.
   Before this fix there were TWO adminLogin copies:
   - controllers/auth.controller.js returned { token, admin }
     but read credentials from ENV.ADMIN_EMAIL / ADMIN_PASSWORD,
     which did not exist in config/env.js — so /api/auth/login
     ALWAYS returned 401.
   - controllers/admin.auth.controller.js returned
     { data: { token } } and signed a token with NO email.
   This file is now the only implementation and its response
   carries BOTH shapes, so old and new clients keep working.
   The admin panel (js/auth.js) reads data.data.token.

   Password check: plain ADMIN_PASSWORD, or — if set —
   ADMIN_PASSWORD_HASH (SHA-256 hex via utils/hash.js).
   Tokens now always include the email, and expire after
   JWT_EXPIRES_IN (default 12h, was 7d).
========================================================= */
const ADMIN_EMAIL = ENV.ADMIN_EMAIL;
const ADMIN_PASSWORD = ENV.ADMIN_PASSWORD;
const ADMIN_PASSWORD_HASH = ENV.ADMIN_PASSWORD_HASH;

const passwordMatches = (password) => {
  if (ADMIN_PASSWORD_HASH) return compareHash(password, ADMIN_PASSWORD_HASH);
  return password === ADMIN_PASSWORD;
};

/* =========================================================
   GENERATE JWT
========================================================= */
const generateToken = () => {
  return jwt.sign(
    { role: "admin", email: ADMIN_EMAIL },
    ENV.JWT_SECRET,
    { expiresIn: ENV.JWT_EXPIRES_IN }
  );
};

/* =========================================================
   ADMIN LOGIN
   POST /api/auth/login  and  POST /api/admin/login
========================================================= */
export const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password required"
      });
    }

    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
      console.error("Admin credentials are not configured in the environment");
      return res.status(500).json({
        success: false,
        message: "Admin login is not configured"
      });
    }

    if (email !== ADMIN_EMAIL || !passwordMatches(password)) {
      return res.status(401).json({
        success: false,
        message: "Invalid admin credentials"
      });
    }

    const token = generateToken();

    res.json({
      success: true,
      message: "Admin login successful",
      token,
      data: { token },
      admin: {
        email: ADMIN_EMAIL,
        role: "admin"
      }
    });
  } catch (error) {
    console.error("Admin login error:", error.message);
    res.status(500).json({
      success: false,
      message: "Admin login failed"
    });
  }
};

/* =========================================================
   ADMIN PROFILE
========================================================= */
export const adminProfile = async (req, res) => {
  res.json({
    success: true,
    data: {
      email: ADMIN_EMAIL,
      role: "admin"
    },
    admin: {
      email: ADMIN_EMAIL,
      role: "admin"
    }
  });
};

/* =========================================================
   ADMIN LOGOUT
   Note: JWTs cannot be revoked server-side here. Logout
   clears the token in the admin panel; the token stays valid
   until it expires (default 12h). A token blocklist is a
   future improvement — see README.
========================================================= */
export const adminLogout = async (req, res) => {
  res.json({
    success: true,
    message: "Admin logged out successfully"
  });
};
