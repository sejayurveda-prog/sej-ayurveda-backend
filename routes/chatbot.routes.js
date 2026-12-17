import express from "express";
import { createChatbotLead } from "../controllers/chatbot.controller.js";
import { leadLimiter } from "../middlewares/rateLimit.js";

const router = express.Router();

/* =========================================================
   CHATBOT LEAD ROUTE — NEW (Dec 2026)
   POST /api/chatbot/lead — the website chatbot posts here.
   Rate-limited: 30 leads per hour per IP.
========================================================= */
router.post("/lead", leadLimiter, createChatbotLead);

export default router;
