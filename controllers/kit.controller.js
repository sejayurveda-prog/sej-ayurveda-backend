import { randomUUID } from "crypto";
import {
  getAllRows,
  addRow,
  updateRowById,
  deleteRowById
} from "../services/google-sheet.service.js";

import {
  isNonEmptyString,
  isValidSlug,
  toPositiveNumber
} from "../utils/validate.js";

/* =========================================================
   SHEET CONFIG
========================================================= */
const SHEET_NAME = "Kits";

/* Only these fields may be updated — before this fix the whole
   request body was passed to the sheet, so a caller could
   overwrite the id or inject extra columns. */
const UPDATABLE_FIELDS = ["name", "slug", "price", "description", "status"];

/* =========================================================
   GET ALL KITS (PUBLIC)
========================================================= */
export const getAllKits = async (req, res) => {
  try {
    const kits = await getAllRows(SHEET_NAME);

    res.json({
      success: true,
      data: kits
    });
  } catch (error) {
    console.error("Get kits error:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to fetch kits"
    });
  }
};

/* =========================================================
   GET SINGLE KIT BY SLUG (PUBLIC)
========================================================= */
export const getKitBySlug = async (req, res) => {
  try {
    const { slug } = req.params;

    const kits = await getAllRows(SHEET_NAME);
    const kit = kits.find((k) => k.slug === slug);

    if (!kit) {
      return res.status(404).json({
        success: false,
        message: "Kit not found"
      });
    }

    res.json({
      success: true,
      data: kit
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch kit"
    });
  }
};

/* =========================================================
   CREATE KIT (ADMIN)
========================================================= */
export const createKit = async (req, res) => {
  try {
    const { name, slug, price, description } = req.body;

    const cleanPrice = toPositiveNumber(price);
    if (
      !isNonEmptyString(name, 100) ||
      !isValidSlug(slug) ||
      cleanPrice === null ||
      (description !== undefined && !isNonEmptyString(description, 1000))
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Valid name, URL-safe slug (lowercase letters, numbers, hyphens) and positive price are required."
      });
    }

    const newKit = {
      id: randomUUID(),
      name: name.trim(),
      slug,
      price: cleanPrice,
      description: description ? description.trim() : "",
      status: "ACTIVE",
      createdAt: new Date().toISOString()
    };

    await addRow(SHEET_NAME, newKit);

    res.json({
      success: true,
      message: "Kit created successfully",
      data: newKit
    });
  } catch (error) {
    console.error("Create kit error:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to create kit"
    });
  }
};

/* =========================================================
   UPDATE KIT (ADMIN)
========================================================= */
export const updateKit = async (req, res) => {
  try {
    const { id } = req.params;

    const updateData = {};
    for (const field of UPDATABLE_FIELDS) {
      if (req.body[field] === undefined) continue;
      if (field === "price") {
        const cleanPrice = toPositiveNumber(req.body.price);
        if (cleanPrice === null) {
          return res.status(400).json({
            success: false,
            message: "Price must be a positive number."
          });
        }
        updateData.price = cleanPrice;
      } else if (field === "slug") {
        if (!isValidSlug(req.body.slug)) {
          return res.status(400).json({
            success: false,
            message: "Slug must be lowercase letters, numbers and hyphens."
          });
        }
        updateData.slug = req.body.slug;
      } else if (isNonEmptyString(req.body[field], 1000)) {
        updateData[field] = req.body[field].trim();
      } else {
        return res.status(400).json({
          success: false,
          message: `Invalid value for ${field}.`
        });
      }
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields to update."
      });
    }

    await updateRowById(SHEET_NAME, id, updateData);

    res.json({
      success: true,
      message: "Kit updated successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update kit"
    });
  }
};

/* =========================================================
   DELETE KIT (ADMIN)
========================================================= */
export const deleteKit = async (req, res) => {
  try {
    const { id } = req.params;

    await deleteRowById(SHEET_NAME, id);

    res.json({
      success: true,
      message: "Kit deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to delete kit"
    });
  }
};
