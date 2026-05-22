const dotenv = require("dotenv");
dotenv.config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const authRoutes        = require("./routes/authRoutes");
const dashboardRoutes   = require("./routes/dashboardRoutes");
const superAdminRoutes  = require("./routes/superAdminRoutes");
const userManagementRoutes  = require("./routes/userManagementRoutes");

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173", credentials: true }));
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

app.use("/api/auth",        authRoutes);
app.use("/api/dashboard",   dashboardRoutes);
app.use("/api/super-admin", superAdminRoutes);
app.use("/api/user-management", userManagementRoutes);

app.get("/", (req, res) => res.json({ message: "Sentinel API running" }));

const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("✅ MongoDB connected");
    app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error("❌ MongoDB connection failed:", err.message);
    process.exit(1);
  });