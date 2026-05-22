const Admin = require("../models/admin");

const MANAGEABLE_TYPES = ["nda_admin", "army_major_admin", "doctoral_clinical_admin"];

// @desc  List all non-super admins grouped by status
// @route GET /api/super-admin/admins
const listAdmins = async (req, res) => {
  try {
    if (req.admin.adminType !== "super_admin")
      return res.status(403).json({ message: "Access denied. Super Admin only." });

    const admins = await Admin.find(
      { adminType: { $in: MANAGEABLE_TYPES } },
      "-password"
    ).sort({ createdAt: -1 });

    const pending  = admins.filter(a => a.status === "pending");
    const approved = admins.filter(a => a.status === "approved");
    const rejected = admins.filter(a => a.status === "rejected");

    res.status(200).json({ pending, approved, rejected });
  } catch (error) {
    res.status(500).json({ message: "Server error.", error: error.message });
  }
};

// @desc  Approve an admin
// @route PATCH /api/super-admin/admins/:adminId/approve
const approveAdmin = async (req, res) => {
  try {
    if (req.admin.adminType !== "super_admin")
      return res.status(403).json({ message: "Access denied. Super Admin only." });

    const admin = await Admin.findById(req.params.adminId);
    if (!admin)
      return res.status(404).json({ message: "Admin not found." });

    if (!MANAGEABLE_TYPES.includes(admin.adminType))
      return res.status(400).json({ message: "Cannot manage this admin type." });

    admin.status = "approved";
    await admin.save();

    res.status(200).json({ message: `${admin.userId} approved successfully.`, admin });
  } catch (error) {
    res.status(500).json({ message: "Server error.", error: error.message });
  }
};

// @desc  Reject an admin
// @route PATCH /api/super-admin/admins/:adminId/reject
const rejectAdmin = async (req, res) => {
  try {
    if (req.admin.adminType !== "super_admin")
      return res.status(403).json({ message: "Access denied. Super Admin only." });

    const admin = await Admin.findById(req.params.adminId);
    if (!admin)
      return res.status(404).json({ message: "Admin not found." });

    if (!MANAGEABLE_TYPES.includes(admin.adminType))
      return res.status(400).json({ message: "Cannot manage this admin type." });

    admin.status = "rejected";
    await admin.save();

    res.status(200).json({ message: `${admin.userId} rejected.`, admin });
  } catch (error) {
    res.status(500).json({ message: "Server error.", error: error.message });
  }
};

// @desc  Revoke access (set back to pending) — soft remove
// @route PATCH /api/super-admin/admins/:adminId/revoke
const revokeAdmin = async (req, res) => {
  try {
    if (req.admin.adminType !== "super_admin")
      return res.status(403).json({ message: "Access denied. Super Admin only." });

    const admin = await Admin.findById(req.params.adminId);
    if (!admin)
      return res.status(404).json({ message: "Admin not found." });

    if (!MANAGEABLE_TYPES.includes(admin.adminType))
      return res.status(400).json({ message: "Cannot manage this admin type." });

    admin.status = "rejected";
    await admin.save();

    res.status(200).json({ message: `${admin.userId}'s access has been revoked.`, admin });
  } catch (error) {
    res.status(500).json({ message: "Server error.", error: error.message });
  }
};

// @desc  Permanently delete an admin
// @route DELETE /api/super-admin/admins/:adminId
const deleteAdmin = async (req, res) => {
  try {
    if (req.admin.adminType !== "super_admin")
      return res.status(403).json({ message: "Access denied. Super Admin only." });

    const admin = await Admin.findById(req.params.adminId);
    if (!admin)
      return res.status(404).json({ message: "Admin not found." });

    if (!MANAGEABLE_TYPES.includes(admin.adminType))
      return res.status(400).json({ message: "Cannot delete this admin type." });

    await Admin.findByIdAndDelete(req.params.adminId);

    res.status(200).json({ message: `${admin.userId} has been permanently removed.` });
  } catch (error) {
    res.status(500).json({ message: "Server error.", error: error.message });
  }
};

module.exports = { listAdmins, approveAdmin, rejectAdmin, revokeAdmin, deleteAdmin };