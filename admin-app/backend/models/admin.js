const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const VALID_ADMIN_TYPES = ["super_admin", "nda_admin", "army_major_admin", "doctoral_clinical_admin"];

const adminSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: [true, "User ID is required"],
      unique: true,
      trim: true,
      minlength: [1, "User ID cannot be empty"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [1, "Password cannot be empty"],
    },
    adminType: {
      type: String,
      required: [true, "Admin type is required"],
      enum: {
        values: VALID_ADMIN_TYPES,
        message: "Invalid admin type selected.",
      },
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true }
);

adminSchema.pre("save", async function (next) {
  // Auto-approve super admins on creation
  if (this.isNew && this.adminType === "super_admin") {
    this.status = "approved";
  }
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

adminSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("Admin", adminSchema);