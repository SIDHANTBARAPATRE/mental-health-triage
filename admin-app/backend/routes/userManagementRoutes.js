const express     = require("express");
const router      = express.Router();
const multer      = require("multer");
const { protect } = require("../middleware/authMiddleware");
const {
  createSingle,
  uploadExcel,
  getCredentials,
  deleteCredential,
  deleteAllCredentials,
  downloadCredentialsExcel,
  sendEmailOne,
  sendEmailAll,
} = require("../controllers/userManagementController");

const upload = multer({
  storage: multer.memoryStorage(),
  limits:  { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
    ];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error("Only .xlsx and .xls files are allowed."));
  },
});

// ── Existing routes ────────────────────────────────────────────────────────────
router.post("/create",                          protect, createSingle);
router.post("/upload",                          protect, upload.single("file"), uploadExcel);
router.get("/credentials",                      protect, getCredentials);
router.get("/credentials/download",             protect, downloadCredentialsExcel);
router.delete("/credentials/:credentialId",     protect, deleteCredential);
router.delete("/credentials",                   protect, deleteAllCredentials);

// ── NEW: Email routes ──────────────────────────────────────────────────────────
// IMPORTANT: "send-all-emails" must come BEFORE "/:credentialId/send-email"
// so Express doesn't try to treat "send-all-emails" as a credentialId param.
router.post("/credentials/send-all-emails",              protect, sendEmailAll);
router.post("/credentials/:credentialId/send-email",     protect, sendEmailOne);

module.exports = router;