/* =========================================================
   DEPRECATED — do not add new logic here.
   This file used to contain a second, different copy of
   adminLogin (different response shape, token without email).
   It now re-exports the single implementation from
   auth.controller.js so /api/admin/login keeps working.
========================================================= */
export {
  adminLogin,
  adminProfile,
  adminLogout
} from "./auth.controller.js";
