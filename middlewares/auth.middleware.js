import jwt from "jsonwebtoken";
import ENV from "../config/env.js";

/* =========================================================
   ADMIN AUTH MIDDLEWARE — single source of truth.
   Before this fix there were TWO protectAdmin middlewares:
   - middlewares/auth.middleware.js checked decoded.role
   - middlewares/admin.middleware.js checked decoded.email
   They disagreed, so a token that passed one route could get
   403 on another. All routes now use this one.

   Rule: role must be "admin". If the token carries an email
   AND ADMIN_EMAIL is configured, the email must also match.
   Tokens issued before this fix carry no email, so they are
   accepted on role alone until the admin logs in again and
   gets a new token (new tokens always include the email).
========================================================= */

export const protectAdmin = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authorization token missing"
      });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, ENV.JWT_SECRET);

    if (decoded.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin access only"
      });
    }

    if (
      decoded.email &&
      ENV.ADMIN_EMAIL &&
      decoded.email !== ENV.ADMIN_EMAIL
    ) {
      return res.status(403).json({
        success: false,
        message: "Admin access only"
      });
    }

    req.admin = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token"
    });
  }
};
