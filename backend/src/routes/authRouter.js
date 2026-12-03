import express from "express";
import { rateLimit } from "express-rate-limit";
import { isAuthenticated, login, logout, register, resetPassword, sendResetOtp, sendVerifyOtp, verifyEmail } from "../controllers/authController.js";
import userAuth from "../../middleware/userAuth.js";

const authRouter = express.Router();
const limiter = (max) => rateLimit({ windowMs: 15 * 60 * 1000, limit: max, standardHeaders: "draft-8", legacyHeaders: false, message: { success: false, message: "Too many attempts. Please try again later." } });
authRouter.post("/register", limiter(5), register);
authRouter.post("/login", limiter(10), login);
authRouter.post("/logout", logout);
authRouter.post("/send-verify-otp", limiter(5), userAuth, sendVerifyOtp);
authRouter.post("/verify-account", limiter(10), userAuth, verifyEmail);
authRouter.post("/is-auth", userAuth, isAuthenticated);
authRouter.post("/send-reset-otp", limiter(5), sendResetOtp);
authRouter.post("/reset-password", limiter(10), resetPassword);
export default authRouter;
