import { randomUUID } from "crypto";
import {
  createRazorpayOrder,
  verifyPaymentSignature,
  getOrderPaymentDetails
} from "../config/payment.js";

import {
  getAllRows,
  addRow,
  updateRowById
} from "../services/google-sheet.service.js";

import ENV from "../config/env.js";

import {
  normalizeIndianPhone,
  isNonEmptyString,
  toPositiveNumber,
  PAYMENT_TYPES,
  ORDER_STATUSES
} from "../utils/validate.js";

/* =========================================================
   GOOGLE SHEET CONFIG
   NOTE: the Orders sheet uses "OrderID" (not "id") as its ID
   column. updateRowById must be told that — before this fix
   it searched for an "id" header, so every order update
   (payment verify, status change) failed with
   "ID column not found".
========================================================= */
const SHEET_NAME = "Orders";
const ID_COLUMN = "OrderID";

/* =========================================================
   CREATE ORDER (PARTIAL OR FULL)
   Prices are NOT changed here. TODO(Sumit — 2026-12-17):
   code advance is 150 but ORD-001 actually took 100 advance
   on a 1500 total. Confirm the correct advance before
   showing prices on the website.
========================================================= */
export const createOrder = async (req, res) => {
  try {
    const {
      name,
      phone,
      kitName,
      totalAmount,
      paymentType, // PARTIAL | FULL
      address
    } = req.body;

    const cleanPhone = normalizeIndianPhone(phone);
    const cleanTotal = toPositiveNumber(totalAmount);

    if (
      !isNonEmptyString(name, 100) ||
      !cleanPhone ||
      !isNonEmptyString(kitName, 100) ||
      cleanTotal === null ||
      !PAYMENT_TYPES.includes(paymentType) ||
      (address !== undefined && !isNonEmptyString(address, 500))
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Valid name, 10-digit mobile number, kit name, positive total amount and payment type (PARTIAL/FULL) are required."
      });
    }

    if (
      paymentType === "PARTIAL" &&
      cleanTotal <= ENV.ORDER_ADVANCE_AMOUNT
    ) {
      return res.status(400).json({
        success: false,
        message: `Partial payment needs a total above the advance of ${ENV.ORDER_ADVANCE_AMOUNT}.`
      });
    }

    // Calculate payment safely (backend-controlled)
    const paymentDetails = getOrderPaymentDetails({
      totalAmount: cleanTotal,
      paymentType
    });

    const orderId = randomUUID();

    // Create Razorpay order only for prepaid amount
    const razorpayOrder = await createRazorpayOrder({
      amount: paymentDetails.paidAmount,
      receipt: `order_${orderId}`,
      notes: {
        orderId,
        kitName,
        paymentType
      }
    });

    // Save initial order in Google Sheet
    const orderRow = {
      OrderID: orderId,
      Name: name.trim(),
      Phone: cleanPhone,
      KitName: kitName.trim(),
      TotalAmount: cleanTotal,
      PaidAmount: paymentDetails.paidAmount,
      DueAmount: paymentDetails.dueAmount,
      PaymentType: paymentType,
      PaymentStatus: "PENDING",
      Address: address ? address.trim() : "",
      Status: "CREATED",
      CreatedAt: new Date().toISOString()
    };

    await addRow(SHEET_NAME, orderRow);

    res.json({
      success: true,
      message: "Order created. Proceed to payment.",
      razorpayOrder
    });
  } catch (error) {
    console.error("Create order error:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to create order"
    });
  }
};

/* =========================================================
   VERIFY ORDER PAYMENT
========================================================= */
export const verifyOrderPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderId
    } = req.body;

    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature ||
      !orderId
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

    // Update order in Google Sheet
    await updateRowById(
      SHEET_NAME,
      orderId,
      {
        PaymentStatus: "PAID",
        Status: "CONFIRMED",
        TransactionId: razorpay_payment_id
      },
      ID_COLUMN
    );

    res.json({
      success: true,
      message: "Payment verified and order confirmed"
    });
  } catch (error) {
    console.error("Verify order payment error:", error.message);
    res.status(500).json({
      success: false,
      message: "Payment verification failed"
    });
  }
};

/* =========================================================
   GET USER ORDERS (BY PHONE)
========================================================= */
export const getUserOrders = async (req, res) => {
  try {
    const phone = normalizeIndianPhone(req.params.phone);
    if (!phone) {
      return res.status(400).json({
        success: false,
        message: "Valid 10-digit mobile number required"
      });
    }

    const orders = await getAllRows(SHEET_NAME);
    const userOrders = orders.filter((o) => o.Phone === phone);

    res.json({
      success: true,
      data: userOrders
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch user orders"
    });
  }
};

/* =========================================================
   GET ALL ORDERS (ADMIN)
========================================================= */
export const getAllOrders = async (req, res) => {
  try {
    const orders = await getAllRows(SHEET_NAME);

    res.json({
      success: true,
      data: orders
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch orders"
    });
  }
};

/* =========================================================
   UPDATE ORDER STATUS (ADMIN)
========================================================= */
export const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${ORDER_STATUSES.join(", ")}`
      });
    }

    await updateRowById(SHEET_NAME, id, { Status: status }, ID_COLUMN);

    res.json({
      success: true,
      message: "Order status updated"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update order status"
    });
  }
};
