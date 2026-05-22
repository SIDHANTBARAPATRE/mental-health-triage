const User                  = require("../models/User");
const GeneratedCredential   = require("../models/GeneratedCredential");
const bcrypt                = require("bcryptjs");
const XLSX                  = require("xlsx");
const { sendCredentialEmail } = require("../utils/emailService"); // adjust path if needed

const VALID_ROLES = ["cadet", "army_men", "ptsd_victim"];

// ── Helpers ───────────────────────────────────────────────────────────────────

const generateOperatorId = (role) => {
  const prefix = { cadet: "CDT", army_men: "ARM", ptsd_victim: "PSV" }[role] || "USR";
  const digits = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${digits}`;
};

const generatePassword = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  return Array.from({ length: 10 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
};

const uniqueOperatorId = async (role, attempts = 5) => {
  for (let i = 0; i < attempts; i++) {
    const id = generateOperatorId(role);
    if (!(await User.findOne({ operatorId: id }))) return id;
  }
  throw new Error("Could not generate a unique operator ID. Please try again.");
};

const createUser = async ({ name, email, role, adminId, adminType, source = "manual" }) => {
  if (!VALID_ROLES.includes(role))
    throw new Error(`Invalid role "${role}". Must be one of: ${VALID_ROLES.join(", ")}`);

  const emailRegex = /^\S+@\S+\.\S+$/;
  if (!emailRegex.test(email)) throw new Error(`Invalid email: ${email}`);

  const existing = await User.findOne({ email: email.toLowerCase().trim() });
  if (existing) throw new Error(`Email already registered: ${email}`);

  const operatorId     = await uniqueOperatorId(role);
  const plainPassword  = generatePassword();
  const salt           = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(plainPassword, salt);

  await User.create({
    operatorId,
    email:    email.toLowerCase().trim(),
    password: hashedPassword,
    role,
    name:     name?.trim() || "",
  });

  await GeneratedCredential.create({
    name:          name?.trim() || "",
    email:         email.toLowerCase().trim(),
    role,
    operatorId,
    password:      plainPassword,
    createdBy:     adminId,
    createdByType: adminType,
    source,
  });

  return {
    name:       name?.trim() || "",
    email:      email.toLowerCase().trim(),
    role,
    operatorId,
    password:   plainPassword,
  };
};

// ── Controllers ───────────────────────────────────────────────────────────────

// @desc  Manually create a single user
// @route POST /api/user-management/create
const createSingle = async (req, res) => {
  try {
    const { name, email, role } = req.body;
    if (!email || !role)
      return res.status(400).json({ message: "Email and role are required." });

    const credentials = await createUser({
      name, email, role,
      adminId:   req.admin._id,
      adminType: req.admin.adminType,
      source:    "manual",
    });

    res.status(201).json({ message: "User created successfully.", credentials });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc  Bulk create users from uploaded Excel file
// @route POST /api/user-management/upload
const uploadExcel = async (req, res) => {
  try {
    if (!req.file)
      return res.status(400).json({ message: "No file uploaded." });

    const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
    const sheet    = workbook.Sheets[workbook.SheetNames[0]];
    const rows     = XLSX.utils.sheet_to_json(sheet, { defval: "" });

    if (!rows.length)
      return res.status(400).json({ message: "Excel sheet is empty." });

    const created = [];
    const failed  = [];

    for (let i = 0; i < rows.length; i++) {
      const row   = rows[i];
      const name  = String(row["name"]  || row["Name"]  || row["NAME"]  || "").trim();
      const email = String(row["email"] || row["Email"] || row["EMAIL"] || "").trim();
      const role  = String(row["role"]  || row["Role"]  || row["ROLE"]  || "").trim().toLowerCase();

      if (!email || !role) {
        failed.push({ row: i + 2, reason: "Missing email or role", data: row });
        continue;
      }

      try {
        const credentials = await createUser({
          name, email, role,
          adminId:   req.admin._id,
          adminType: req.admin.adminType,
          source:    "excel",
        });
        created.push(credentials);
      } catch (err) {
        failed.push({ row: i + 2, email, reason: err.message });
      }
    }

    res.status(200).json({
      message: `Processed ${rows.length} rows. Created: ${created.length}, Failed: ${failed.length}.`,
      created,
      failed,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to process file.", error: error.message });
  }
};

// @desc  Fetch persisted credentials (scoped by admin type)
// @route GET /api/user-management/credentials
const getCredentials = async (req, res) => {
  try {
    const { adminType, _id: adminId } = req.admin;
    const query = adminType === "super_admin" ? {} : { createdBy: adminId };

    const rows = await GeneratedCredential.find(query)
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({ credentials: rows });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch credentials.", error: error.message });
  }
};

// @desc  Delete a single credential record + the corresponding User document
// @route DELETE /api/user-management/credentials/:credentialId
const deleteCredential = async (req, res) => {
  try {
    const { credentialId } = req.params;
    const { adminType, _id: adminId } = req.admin;

    const credential = await GeneratedCredential.findById(credentialId);
    if (!credential)
      return res.status(404).json({ message: "Credential record not found." });

    if (adminType !== "super_admin" && String(credential.createdBy) !== String(adminId))
      return res.status(403).json({ message: "Access denied. You can only delete credentials you created." });

    await User.findOneAndDelete({ email: credential.email });
    await GeneratedCredential.findByIdAndDelete(credentialId);

    res.status(200).json({ message: "User and credential record deleted successfully." });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete credential.", error: error.message });
  }
};

// @desc  Delete ALL credential records visible to this admin + their User documents
// @route DELETE /api/user-management/credentials
const deleteAllCredentials = async (req, res) => {
  try {
    const { adminType, _id: adminId } = req.admin;
    const query = adminType === "super_admin" ? {} : { createdBy: adminId };

    const credentials = await GeneratedCredential.find(query).lean();

    if (!credentials.length)
      return res.status(200).json({ message: "No credential records to delete.", deletedCount: 0 });

    const emails = credentials.map((c) => c.email);

    await User.deleteMany({ email: { $in: emails } });
    const result = await GeneratedCredential.deleteMany(query);

    res.status(200).json({
      message: `Deleted ${result.deletedCount} credential record(s) and their user accounts.`,
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete credentials.", error: error.message });
  }
};

// @desc  Download credentials as Excel (scoped)
// @route GET /api/user-management/credentials/download
const downloadCredentialsExcel = async (req, res) => {
  try {
    const { adminType, _id: adminId } = req.admin;
    const query = adminType === "super_admin" ? {} : { createdBy: adminId };

    const rows = await GeneratedCredential.find(query)
      .sort({ createdAt: -1 })
      .lean();

    if (!rows.length)
      return res.status(404).json({ message: "No credentials found to export." });

    const sheetData = rows.map((r) => ({
      "Name":        r.name || "",
      "Email":       r.email,
      "Role":        r.role,
      "Operator ID": r.operatorId,
      "Password":    r.password,
      "Source":      r.source,
      "Created By":  r.createdByType,
      "Created At":  new Date(r.createdAt).toLocaleString(),
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(sheetData);

    const colWidths = Object.keys(sheetData[0] || {}).map((key) => ({
      wch: Math.max(key.length, ...sheetData.map((r) => String(r[key] || "").length)) + 2,
    }));
    ws["!cols"] = colWidths;

    XLSX.utils.book_append_sheet(wb, ws, "Credentials");
    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

    const filename = adminType === "super_admin"
      ? "all_credentials.xlsx"
      : `credentials_${adminType}_${adminId}.xlsx`;

    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.send(buffer);
  } catch (error) {
    res.status(500).json({ message: "Failed to generate Excel.", error: error.message });
  }
};

// ── NEW: Email endpoints ───────────────────────────────────────────────────────

// @desc  Send credentials email to a single user by credential ID
// @route POST /api/user-management/credentials/:credentialId/send-email
const sendEmailOne = async (req, res) => {
  try {
    const { credentialId } = req.params;
    const { adminType, _id: adminId } = req.admin;

    const credential = await GeneratedCredential.findById(credentialId).lean();
    if (!credential)
      return res.status(404).json({ message: "Credential record not found." });

    // Scope check
    if (adminType !== "super_admin" && String(credential.createdBy) !== String(adminId))
      return res.status(403).json({ message: "Access denied. You can only email credentials you created." });

    await sendCredentialEmail({
      name:       credential.name,
      email:      credential.email,
      operatorId: credential.operatorId,
      password:   credential.password,
      role:       credential.role,
    });

    res.status(200).json({ message: `Credentials sent to ${credential.email}.` });
  } catch (error) {
    res.status(500).json({ message: "Failed to send email.", error: error.message });
  }
};

// @desc  Send credentials email to ALL users visible to this admin
// @route POST /api/user-management/credentials/send-all-emails
const sendEmailAll = async (req, res) => {
  try {
    const { adminType, _id: adminId } = req.admin;
    const query = adminType === "super_admin" ? {} : { createdBy: adminId };

    const credentials = await GeneratedCredential.find(query).lean();

    if (!credentials.length)
      return res.status(200).json({ message: "No credentials to email.", sent: 0, failed: 0 });

    const results = await Promise.allSettled(
      credentials.map((c) =>
        sendCredentialEmail({
          name:       c.name,
          email:      c.email,
          operatorId: c.operatorId,
          password:   c.password,
          role:       c.role,
        })
      )
    );

    const sent   = results.filter((r) => r.status === "fulfilled").length;
    const failed = results.filter((r) => r.status === "rejected").length;
    const errors = results
      .map((r, i) => r.status === "rejected" ? { email: credentials[i].email, reason: r.reason?.message } : null)
      .filter(Boolean);

    res.status(200).json({
      message: `Emails sent: ${sent}, Failed: ${failed}.`,
      sent,
      failed,
      errors,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to send emails.", error: error.message });
  }
};

module.exports = {
  createSingle,
  uploadExcel,
  getCredentials,
  deleteCredential,
  deleteAllCredentials,
  downloadCredentialsExcel,
  sendEmailOne,
  sendEmailAll,
};