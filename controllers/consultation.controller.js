import { randomUUID } from "crypto";
import {
  createRazorpayOrder,
  verifyPaymentSignature,
  getConsultationAmount
} from "../config/payment.js";

import {
  addRow,
  getAllRows,
  updateRowById
} from "../services/google-sheet.service.js";

import {
  normalizeIndianPhone,
  isNonEmptyString,
  isValidEmail,
  CONSULTATION_TYPES,
  CONSULTATION_STATUSES
} from "../utils/validate.js";

/* =========================================================
   GOOGLE SHEET CONFIG
========================================================= */
const SHEET_NAME = "Consultations";

/* =========================================================
   CREATE CONSULTATION (FULL PREPAID)
========================================================= */
export const createConsultation = async (req, res) => {
  try {
    const {
      name,
      phone,
      email,
      consultationType, // audio | video
      problem
    } = req.body;

    // Validation — reject bad input with a clear 400 instead of
    // passing it to Razorpay / Google Sheets.
    const cleanPhone = normalizeIndianPhone(phone);
    if (
      !isNonEmptyString(name, 100) ||
      !cleanPhone ||
      !CONSULTATION_TYPES.includes(consultationType) ||
      !isNonEmptyString(problem, 1000) ||
      !isValidEmail(email)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Valid name, 10-digit Indian mobile number, consultation type (audio/video) and problem are required."
      });
    }

    // Amount is calculated server-side only — never trust the client.
    let amount;
    try {
      amount = getConsultationAmount(consultationType);
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: "Invalid consultation type"
      });
    }

    const consultationId = randomUUID();

    // Create Razorpay Order
    const razorpayOrder = await createRazorpayOrder({
      amount,
      receipt: `consult_${consultationId}`,
      notes: {
        consultationId,
        consultationType
      }
    });

    // Save initial data to Google Sheet
    const row = {
      id: consultationId,
      Name: name.trim(),
      Phone: cleanPhone,
      Email: email ? email.trim() : "",
      ConsultationType: consultationType,
      Problem: problem.trim(),
      Amount: amount,
      PaymentStatus: "PENDING",
      TransactionId: "",
      ScheduledDateTime: "",
      Status: "CREATED",
      CreatedAt: new Date().toISOString()
    };

    await addRow(SHEET_NAME, row);

    return res.json({
      success: true,
      message: "Consultation created. Proceed to payment.",
      consultationId,
      razorpayOrder
    });
  } catch (error) {
    console.error("Create consultation error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create consultation"
    });
  }
};

/* =========================================================
   VERIFY CONSULTATION PAYMENT
========================================================= */
export const verifyConsultationPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      consultationId
    } = req.body;

    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature ||
      !consultationId
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment verification data missing"
      });
    }

    const isValid = verifyPaymentSignature({
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    });

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment signature"
      });
    }

    await updateRowById(SHEET_NAME, consultationId, {
      PaymentStatus: "PAID",
      TransactionId: razorpay_payment_id,
      Status: "PAID"
    });

    return res.json({
      success: true,
      message: "Consultation payment verified successfully"
    });
  } catch (error) {
    console.error("Verify payment error:", error);
    return res.status(500).json({
      success: false,
      message: "Payment verification failed"
    });
  }
};

/* =========================================================
   GET CONSULTATIONS BY PHONE (USER)
========================================================= */
export const getConsultationsByPhone = async (req, res) => {
  try {
    const phone = normalizeIndianPhone(req.params.phone);
    if (!phone) {
      return res.status(400).json({
        success: false,
        message: "Valid 10-digit mobile number required"
      });
    }

    const rows = await getAllRows(SHEET_NAME);
    const userConsultations = rows.filter((r) => r.Phone === phone);

    return res.json({
      success: true,
      data: userConsultations
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch consultations"
    });
  }
};

/* =========================================================
   GET ALL CONSULTATIONS (ADMIN)
========================================================= */
export const getAllConsultations = async (req, res) => {
  try {
    const rows = await getAllRows(SHEET_NAME);

    return res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch consultations"
    });
  }
};

/* =========================================================
   UPDATE CONSULTATION STATUS (ADMIN)
========================================================= */
export const updateConsultationStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, scheduledDateTime } = req.body;

    if (!CONSULTATION_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${CONSULTATION_STATUSES.join(", ")}`
      });
    }

    await updateRowById(SHEET_NAME, id, {
      Status: status,
      ScheduledDateTime: scheduledDateTime || ""
    });

    return res.json({
      success: true,
      message: "Consultation updated successfully"
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update consultation"
    });
  }
};
