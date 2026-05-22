const mongoose = require("mongoose");

const answerSchema = new mongoose.Schema({
  scenarioId:  { type: Number, required: true },
  title:       { type: String, required: true },
  answer:      { type: String, required: true },
  timedOut:    { type: Boolean, default: false },
  timeUsed:    { type: Number },
  timeLimit:   { type: Number },
});

const ocSchema = new mongoose.Schema({
  user_id:     { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  completedAt: { type: Date, default: Date.now },
  userType:    {
    type: String,
    enum: ["NDA", "ARMY", "NAVY", "PTSD", "NAVY_PTSD"],
    default: "NDA",
  },
  answers:     [answerSchema],
});

module.exports = mongoose.model("Oc", ocSchema);