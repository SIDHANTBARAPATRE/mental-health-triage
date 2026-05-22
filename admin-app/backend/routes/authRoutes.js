const express = require("express");
const router = express.Router();
const { signup, login } = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");

// Public routes
router.post("/signup", signup);
router.post("/login", login);

// Protected route example
router.get("/me", protect, (req, res) => {
  res.status(200).json({ admin: req.admin });
});

module.exports = router;