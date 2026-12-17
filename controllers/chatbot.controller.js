import { randomUUID } from "crypto";
import { addRow } from "../services/google-sheet.service.js";
import {
  normalizeIndianPhone,
  isNonEmptyString
} from "../utils/validate.js";

/* =========================================================
   CHATBOT LEADS — NEW (Dec 2026)
   The website chatbot (chatbot/chatbot.js) has always posted
   leads to POST /api/chatbot/lead — but that route NEVER
   EXISTED on the backend, so every chatbot lead got a 404
   and was silently lost (the chatbot still told the user
   "Our team will contact you shortly").
   This controller saves the lead to the Google Sheet tab
   "ChatbotLeads" (headers: id, Name, Phone, Problem,
   Duration, CreatedAt — the tab must exist, see README).
========================================================= */
const SHEET_NAME = "ChatbotLeads";

export const createChatbotLead = async (req, res) => {
  try {
    const { problem, duration, name, phone } = req.body;

    const cleanPhone = normalizeIndianPhone(phone);
    if (
      !isNonEmptyString(problem, 500) ||
      !isNonEmptyString(duration, 100) ||
      !isNonEmptyString(name, 100) ||
      !cleanPhone
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Valid problem, duration, name and 10-digit mobile number are required."
      });
    }

    const lead = {
      id: randomUUID(),
      Name: name.trim(),
      Phone: cleanPhone,
      Problem: problem.trim(),
      Duration: duration.trim(),
      CreatedAt: new Date().toISOString()
    };

    await addRow(SHEET_NAME, lead);

    return res.json({
      success: true,
      message: "Lead saved. Our team will contact you shortly."
    });
  } catch (error) {
    console.error("Chatbot lead error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to save lead"
    });
  }
};
