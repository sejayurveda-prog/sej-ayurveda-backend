import express from "express";

/* AUTH CONTROLLER */
import {
  adminLogin,
  adminProfile,
  adminLogout
} from "../controllers/admin.auth.controller.js";

/* ADMIN DATA CONTROLLER */
import {
  getDashboardStats,
  getRecentOrders,
  getRecentConsultations,
  getPendingReviews,
  markConsultationScheduled,
  testMail
} from "../controllers/admin.controller.js";

/* KIT CONTROLLER — the admin panel calls /api/admin/kits but
   no such route existed before, so the Kits page always got
   404 "API route not found". */
import {
  getAllKits,
  createKit,
  updateKit,
  deleteKit
} from "../controllers/kit.controller.js";

import ENV from "../config/env.js";

/* MIDDLEWARE — single unified protectAdmin (see
   middlewares/auth.middleware.js). */
import { protectAdmin } from "../middlewares/auth.middleware.js";

const router = express.Router();

/* HEALTH */
router.get("/health", (req, res) => {
  res.json({ success: true });
});

/* AUTH */
router.post("/login", adminLogin);
router.get("/profile", protectAdmin, adminProfile);
router.post("/logout", protectAdmin, adminLogout);

/* DATA */
router.get("/dashboard", protectAdmin, getDashboardStats);
router.get("/orders/recent", protectAdmin, getRecentOrders);
router.get("/consultations/recent", protectAdmin, getRecentConsultations);
router.get("/reviews/pending", protectAdmin, getPendingReviews);

router.put(
  "/consultations/:id/schedule",
  protectAdmin,
  markConsultationScheduled
);

/* KITS (ADMIN) — used by the admin panel kits page. */
router.get("/kits", protectAdmin, getAllKits);
router.post("/kits", protectAdmin, createKit);
router.put("/kits/:id", protectAdmin, updateKit);
router.delete("/kits/:id", protectAdmin, deleteKit);

/* SETTINGS (ADMIN, READ-ONLY) — returns public business
   constants. Prices are NOT editable here on purpose:
   changing them needs Sumit's confirmation (see the price
   mismatch note in config/env.js). */
router.get("/settings", protectAdmin, (req, res) => {
  res.json({
    success: true,
    data: {
      consultationPrices: ENV.CONSULTATION_PRICES,
      orderAdvanceAmount: ENV.ORDER_ADVANCE_AMOUNT,
      whatsappNumber: ENV.WHATSAPP_NUMBER,
      frontendUrl: ENV.FRONTEND_URL || "https://sejayurveda.in"
    }
  });
});

/* TEST MAIL (ADMIN ONLY)
   The old public route GET /api/admin/test-mail-public was
   removed — anyone could hit it and trigger mail sends. */
router.get("/test-mail", protectAdmin, testMail);

export default router;
