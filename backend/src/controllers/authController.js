import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomInt, createHmac, timingSafeEqual } from "node:crypto";
import User from "../models/loginmodel.js";
import transporter from "../config/nodeMailer.js";
import { otpEmail } from "../config/otpEmail.js";

const TTL_MS = 15 * 60 * 1000;
const RESEND_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;
const HASH_ROUNDS = 12;
const normalizeEmail = (value) => typeof value === "string" ? value.trim().toLowerCase() : "";
const validPassword = (value) => typeof value === "string" && value.length >= 8 && Buffer.byteLength(value) <= 72;
const otp = () => String(randomInt(0, 1_000_000)).padStart(6, "0");
const hashOtp = (purpose, userId, value) => createHmac("sha256", process.env.JWT_SECRET).update(`${purpose}:${userId}:${value}`).digest("hex");
const otpMatches = (purpose, user, code, stored) => {
  if (typeof code !== "string" || !/^\d{6}$/.test(code) || !stored) return false;
  return timingSafeEqual(Buffer.from(hashOtp(purpose, user._id, code), "hex"), Buffer.from(stored, "hex"));
};
const cookieOptions = () => ({ httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: process.env.NODE_ENV === "production" ? "none" : "lax", path: "/" });
const setCookie = (res, user) => res.cookie("token", jwt.sign({ id: String(user._id), sv: user.sessionVersion || 0 }, process.env.JWT_SECRET, { expiresIn: "7d", algorithm: "HS256" }), { ...cookieOptions(), maxAge: 7 * 24 * 60 * 60 * 1000 });
const safeUser = (u) => ({ id: u._id, name: u.name, email: u.email, isAccountVerified: u.isAccountVerified, avatarUrl: u.avatarUrl || "", bio: u.bio || "", handles: u.handles || {} });
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const logError = (label, err) => console.error(label, err);
const issueOtp = (user, purpose) => {
  const code = otp();
  user[`${purpose}OtpHash`] = hashOtp(purpose, user._id, code);
  user[`${purpose}OtpExpireAt`] = new Date(Date.now() + TTL_MS);
  user[`${purpose}OtpAttempts`] = 0;
  user[`${purpose}OtpSentAt`] = new Date();
  return code;
};
const clearOtp = (user, purpose) => {
  user[`${purpose}OtpHash`] = undefined;
  user[`${purpose}OtpExpireAt`] = undefined;
  user[`${purpose}OtpAttempts`] = 0;
  user[`${purpose}OtpSentAt`] = undefined;
};
const otpSelection = (purpose) => `+${purpose}OtpHash +${purpose}OtpExpireAt +${purpose}OtpAttempts +${purpose}OtpSentAt`;
const verifyCode = async (user, purpose, code) => {
  const hash = user[`${purpose}OtpHash`];
  const expires = user[`${purpose}OtpExpireAt`];
  const attempts = user[`${purpose}OtpAttempts`] || 0;
  if (!hash || !expires || expires.getTime() <= Date.now() || attempts >= MAX_ATTEMPTS) return false;
  if (!otpMatches(purpose, user, code, hash)) {
    user[`${purpose}OtpAttempts`] = attempts + 1;
    await user.save();
    return false;
  }
  return true;
};
const sendOtpMail = (user, code, purpose) => transporter.sendMail({
  from: { name: "PrepMate", address: process.env.SENDER_EMAIL },
  to: user.email,
  ...otpEmail({ name: user.name, code, purpose, minutes: TTL_MS / 60000 }),
});

export const register = async (req, res) => {
  const { name, password } = req.body || {};
  const email = normalizeEmail(req.body?.email);
  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 100 || !email || !validPassword(password)) {
    return fail(res, 400, "Provide a name, valid email, and password of 8–72 characters");
  }
  try {
    if (await User.exists({ email })) return fail(res, 409, "User already exists");
    const user = new User({ name: name.trim(), email, password: await bcrypt.hash(password, HASH_ROUNDS) });
    const code = issueOtp(user, "verify");
    await user.save();
    setCookie(res, user);
    try { await sendOtpMail(user, code, "verify"); }
    catch (err) { logError("Registration email failed", err); return res.status(201).json({ success: true, user: safeUser(user), message: "Account created. Verification email could not be sent; request a new code." }); }
    return res.status(201).json({ success: true, user: safeUser(user) });
  } catch (err) {
    if (err?.code === 11000) return fail(res, 409, "User already exists");
    if (err?.name === "ValidationError") return fail(res, 400, "Invalid registration details");
    logError("Register", err); return fail(res, 500, "Registration failed");
  }
};

export const login = async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const password = req.body?.password;
  if (!email || typeof password !== "string") return fail(res, 400, "Email and password are required");
  try {
    const user = await User.findOne({ email }).select("+password");
    if (!user || !(await bcrypt.compare(password, user.password))) return fail(res, 401, "Invalid Email or Password");
    setCookie(res, user);
    return res.json({ success: true, user: safeUser(user) });
  } catch (err) { logError("Login", err); return fail(res, 500, "Login failed"); }
};

export const logout = (req, res) => {
  res.clearCookie("token", cookieOptions());
  return res.json({ success: true, message: "Successfully Logged Out" });
};

export const sendVerifyOtp = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select(otpSelection("verify"));
    if (!user) return fail(res, 404, "User not found");
    if (user.isAccountVerified) return fail(res, 400, "Account already verified");
    if (user.verifyOtpSentAt && Date.now() - user.verifyOtpSentAt.getTime() < RESEND_MS) return fail(res, 429, "Wait 60 seconds before requesting another code");
    const code = issueOtp(user, "verify");
    await user.save();
    await sendOtpMail(user, code, "verify");
    return res.json({ success: true, message: "Verification OTP sent on email" });
  } catch (err) { logError("Send verification", err); return fail(res, 500, "Could not send verification code"); }
};

export const verifyEmail = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select(otpSelection("verify"));
    if (!user) return fail(res, 404, "User not found");
    if (user.isAccountVerified) return res.json({ success: true, message: "Account already verified" });
    if (!(await verifyCode(user, "verify", req.body?.OTP))) return fail(res, 400, "Invalid, expired, or exhausted verification code");
    user.isAccountVerified = true;
    clearOtp(user, "verify");
    await user.save();
    return res.json({ success: true, message: "Account Verified" });
  } catch (err) { logError("Verify email", err); return fail(res, 500, "Verification failed"); }
};

export const isAuthenticated = (req, res) => res.json({ success: true });

export const sendResetOtp = async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  if (!email) return fail(res, 400, "Email is required");
  const generic = { success: true, message: "If an account exists, a reset code will be sent" };
  try {
    const user = await User.findOne({ email }).select(otpSelection("reset"));
    if (!user) return res.json(generic);
    if (user.resetOtpSentAt && Date.now() - user.resetOtpSentAt.getTime() < RESEND_MS) return res.json(generic);
    const code = issueOtp(user, "reset");
    await user.save();
    await sendOtpMail(user, code, "reset");
    return res.json(generic);
  } catch (err) { logError("Send reset", err); return fail(res, 500, "Could not process reset request"); }
};

export const resetPassword = async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const { OTP, newPassword } = req.body || {};
  if (!email || !validPassword(newPassword)) return fail(res, 400, "Valid email and new password (8–72 characters) are required");
  try {
    const user = await User.findOne({ email }).select(otpSelection("reset"));
    if (!user || !(await verifyCode(user, "reset", OTP))) return fail(res, 400, "Invalid, expired, or exhausted reset code");
    user.password = await bcrypt.hash(newPassword, HASH_ROUNDS);
    user.passwordChangedAt = new Date();
    user.sessionVersion += 1;
    clearOtp(user, "reset");
    await user.save();
    res.clearCookie("token", cookieOptions());
    return res.json({ success: true, message: "Password has been changed. Please log in again." });
  } catch (err) { logError("Reset password", err); return fail(res, 500, "Password reset failed"); }
};
