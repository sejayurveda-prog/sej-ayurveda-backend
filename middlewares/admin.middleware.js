/* =========================================================
   DEPRECATED — do not add new logic here.
   This file used to contain a second, different copy of
   protectAdmin (it checked decoded.email instead of role).
   It now re-exports the single implementation from
   auth.middleware.js so old imports keep working.
   New code must import from "./auth.middleware.js".
========================================================= */
export { protectAdmin } from "./auth.middleware.js";
