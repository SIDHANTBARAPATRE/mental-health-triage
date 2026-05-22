const mongoose = require("mongoose");

const generatedCredentialSchema = new mongoose.Schema(
  {
    // The user that was created
    name:       { type: String, default: "" },
    email:      { type: String, required: true },
    role:       { type: String, required: true },
    operatorId: { type: String, required: true },

    // Plain-text password — stored once, never re-hashed here
    password: { type: String, required: true },

    // Which admin generated this row
    createdBy:     { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true },
    createdByType: { type: String, required: true }, // e.g. "nda_admin"

    // Source: "manual" | "excel"
    source: { type: String, enum: ["manual", "excel"], default: "manual" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("GeneratedCredential", generatedCredentialSchema);