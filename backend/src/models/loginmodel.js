import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  password: { type: String, required: true, select: false },
  avatarUrl: { type: String, default: "" },
  bio: { type: String, default: "", maxlength: 500 },
  handles: {
    leetcode: { type: String, default: "", trim: true, maxlength: 100 },
    cf: { type: String, default: "", trim: true, maxlength: 100 },
    gfg: { type: String, default: "", trim: true, maxlength: 100 },
  },
  isAccountVerified: { type: Boolean, default: false },
  verifyOtpHash: { type: String, select: false },
  verifyOtpExpireAt: { type: Date, select: false },
  verifyOtpAttempts: { type: Number, default: 0, select: false },
  verifyOtpSentAt: { type: Date, select: false },
  resetOtpHash: { type: String, select: false },
  resetOtpExpireAt: { type: Date, select: false },
  resetOtpAttempts: { type: Number, default: 0, select: false },
  resetOtpSentAt: { type: Date, select: false },
  sessionVersion: {type:Number,default:0},
  passwordChangedAt: { type: Date, default: null },
}, { timestamps: true });

// Explicitly retain the existing 'users' collection. Other modules still import loginmodel.
export default mongoose.models.User || mongoose.model("User", userSchema, "users");
