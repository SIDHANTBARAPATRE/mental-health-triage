const express = require("express");
const router = express.Router();
const { getAllUsers, getUserData } = require("../controllers/dashboardController");
const { protect } = require("../middleware/authMiddleware");

// All dashboard routes are protected
router.get("/users", protect, getAllUsers);
router.get("/users/:userId", protect, getUserData);

module.exports = router;