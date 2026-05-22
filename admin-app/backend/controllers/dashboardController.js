const User = require("../models/User");
const BAEReport = require("../models/BAEReport");
const CBDTReport = require("../models/CBDTReport");
const EMAResult = require("../models/emaResult.model");
const MIReport = require("../models/MIReport");
const Oc = require("../models/Oc");

const ADMIN_ROLE_MAP = {
  super_admin:             ["cadet", "army_men", "ptsd_victim"],
  nda_admin:               ["cadet"],
  army_major_admin:        ["army_men"],
  doctoral_clinical_admin: ["ptsd_victim"],
};

const ADMIN_SCOPE_LABEL = {
  super_admin:             "All Personnel",
  nda_admin:               "Cadets Only",
  army_major_admin:        "Army Men Only",
  doctoral_clinical_admin: "PTSD / Terror-Attack Victims Only",
};

// @desc  Get all users visible to the requesting admin
// @route GET /api/dashboard/users
const getAllUsers = async (req, res) => {
  try {
    const { adminType } = req.admin;
    const allowedRoles = ADMIN_ROLE_MAP[adminType];

    if (!allowedRoles) {
      return res.status(403).json({ message: "Unknown admin type. Access denied." });
    }

    const users = await User.find(
      { role: { $in: allowedRoles } },
      "_id operatorId email role"
    );

    res.status(200).json({
      users,
      adminType,
      scopeLabel: ADMIN_SCOPE_LABEL[adminType],
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch users.", error: error.message });
  }
};

// @desc  Get all data for a specific user
// @route GET /api/dashboard/users/:userId
const getUserData = async (req, res) => {
  try {
    const { userId } = req.params;
    const { adminType } = req.admin;
    const allowedRoles = ADMIN_ROLE_MAP[adminType];

    if (!allowedRoles) {
      return res.status(403).json({ message: "Unknown admin type. Access denied." });
    }

    const user = await User.findById(userId, "_id operatorId email role");
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    if (!allowedRoles.includes(user.role)) {
      return res.status(403).json({
        message: "Access denied. You are not authorized to view this user's data.",
      });
    }

    const [baeReports, cbdtReports, emaResults, miReports, ocResults] =
      await Promise.all([
        BAEReport.find({ userId }),
        CBDTReport.find({ userId }),

        // Exclude heavy blob fields not needed for dashboard display
        EMAResult.find({ user: userId }).select(
          "-emaExport -jsonExportPath"
        ).sort({ createdAt: -1 }),

        // Exclude raw messages array to keep payload light
        MIReport.find({ userId }).select("-messages").sort({ createdAt: -1 }),

        Oc.find({ user_id: userId }),
      ]);

    res.status(200).json({
      user,
      baeReports,
      cbdtReports,
      emaResults,
      miReports,
      ocResults,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch user data.", error: error.message });
  }
};

module.exports = { getAllUsers, getUserData };