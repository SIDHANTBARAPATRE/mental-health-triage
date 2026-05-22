const Admin = require("../models/admin");
const jwt = require("jsonwebtoken");

const VALID_ADMIN_TYPES = ["super_admin", "nda_admin", "army_major_admin", "doctoral_clinical_admin"];

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

const signup = async (req, res) => {
  try {
    const { userId, email, password, adminType } = req.body;

    if (!userId || !email || !password || !adminType)
      return res.status(400).json({ message: "All fields are required." });

    if (!VALID_ADMIN_TYPES.includes(adminType))
      return res.status(400).json({ message: "Invalid admin type selected." });

    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(email))
      return res.status(400).json({ message: "Please enter a valid email address." });

    const existingUser = await Admin.findOne({ $or: [{ email }, { userId }] });
    if (existingUser) {
      if (existingUser.userId === userId)
        return res.status(409).json({ message: "User ID already taken. Choose another." });
      return res.status(409).json({ message: "Email already registered. Please login." });
    }

    const admin = await Admin.create({ userId, email, password, adminType });

    res.status(201).json({
      message: adminType === "super_admin"
        ? "Registration successful."
        : "Registration submitted. Awaiting Super Admin approval.",
      admin: {
        id: admin._id,
        userId: admin.userId,
        email: admin.email,
        adminType: admin.adminType,
        status: admin.status,
      },
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ message: messages[0] });
    }
    if (error.code === 11000) {
      const field = Object.keys(error.keyValue)[0];
      return res.status(409).json({ message: `${field === "userId" ? "User ID" : "Email"} already exists.` });
    }
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

const login = async (req, res) => {
  try {
    const { userId, password, adminType } = req.body;

    if (!userId || !password || !adminType)
      return res.status(400).json({ message: "User ID, password, and admin type are required." });

    if (!VALID_ADMIN_TYPES.includes(adminType))
      return res.status(400).json({ message: "Invalid admin type selected." });

    const admin = await Admin.findOne({ userId });
    if (!admin)
      return res.status(401).json({ message: "Invalid User ID or password." });

    if (admin.adminType !== adminType)
      return res.status(403).json({ message: "Admin type does not match the registered account." });

    const isMatch = await admin.matchPassword(password);
    if (!isMatch)
      return res.status(401).json({ message: "Invalid User ID or password." });

    // Block login based on approval status
    if (admin.status === "pending")
      return res.status(403).json({
        message: "Your account is pending Super Admin approval.",
        status: "pending",
      });

    if (admin.status === "rejected")
      return res.status(403).json({
        message: "Your access request has been rejected by the Super Admin.",
        status: "rejected",
      });

    const token = generateToken(admin._id);

    res.status(200).json({
      message: "Login successful",
      token,
      admin: {
        id: admin._id,
        userId: admin.userId,
        email: admin.email,
        adminType: admin.adminType,
        status: admin.status,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

module.exports = { signup, login };