const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
  listAdmins,
  approveAdmin,
  rejectAdmin,
  revokeAdmin,
  deleteAdmin,
} = require("../controllers/superAdminController");

router.get("/admins",                       protect, listAdmins);
router.patch("/admins/:adminId/approve",    protect, approveAdmin);
router.patch("/admins/:adminId/reject",     protect, rejectAdmin);
router.patch("/admins/:adminId/revoke",     protect, revokeAdmin);
router.delete("/admins/:adminId",           protect, deleteAdmin);

module.exports = router;