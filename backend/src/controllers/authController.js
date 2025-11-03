// controllers/authController.js
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import loginmodel from "../models/loginmodel.js"; // keep your model path
import transporter from "../config/nodeMailer.js";
import userAuth from "../../middleware/userAuth.js";

const JWT_EXPIRES = "7d";
const HASH_ROUNDS = 12;

export const register = async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: "Missing Details" });
  }

  try {
    const existingUser = await loginmodel.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, HASH_ROUNDS);
    const user = new loginmodel({
      name,
      email,
      password: hashedPassword,
      isAccountVerified: false,
    });

    // Generate 6-digit OTP and expiry (15 minutes)
    const OTP = String(Math.floor(100000 + Math.random() * 900000));
    user.verifyOtp = OTP;
    user.verifyOtpExpireAt = new Date(Date.now() + 15 * 60 * 1000); // Date object

    await user.save();

    // create token & cookie
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: JWT_EXPIRES });
    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    // Compose verification email
    const frontendVerifyUrl = (process.env.FRONTEND_URL || "").replace(/\/$/, "");
    const verifyLink = frontendVerifyUrl
      ? `${frontendVerifyUrl}/verify-account?userId=${user._id}`
      : `${process.env.BACKEND_URL || ""}/verify-account?userId=${user._id}`;

    const mailHtml = `
      <div style="font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f9f9f9; padding: 40px 0; text-align: center;">
        <div style="background-color: #ffffff; max-width: 480px; margin: auto; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.08);">
          <div style="background: linear-gradient(135deg, #4f46e5, #9333ea); padding: 20px;">
            <h1 style="color: #fff; margin: 0; font-size: 24px;">Welcome to PrepMate 👋</h1>
          </div>
          <div style="padding: 30px;">
            <p style="font-size: 16px; color: #333;">Hey <strong>${name}</strong>,</p>
            <p style="font-size: 15px; color: #555;">
              Thank you for joining <strong>PrepMate</strong>! Before you dive into your personalized dashboard, please verify your email address.
            </p>
            <p style="font-size: 16px; color: #333; margin-top: 25px;">Your verification code is:</p>
            <div style="font-size: 32px; letter-spacing: 4px; font-weight: bold; color: #4f46e5; margin: 15px 0;">
              ${OTP}
            </div>
            <p style="font-size: 14px; color: #777;">This code will expire in 15 minutes.</p>
            <a href="${verifyLink}"
              style="display: inline-block; background-color: #4f46e5; color: #fff; padding: 12px 20px; border-radius: 6px; text-decoration: none; font-size: 15px; margin-top: 20px;">
              Verify My Account
            </a>
            <p style="font-size: 13px; color: #999; margin-top: 25px;">
              If the button doesn’t work, copy and paste this link into your browser:<br>
              <a href="${verifyLink}" style="color: #4f46e5; word-break: break-all;">${verifyLink}</a>
            </p>
          </div>
          <div style="background-color: #f3f3f3; padding: 10px; font-size: 12px; color: #666;">
            © ${new Date().getFullYear()} PrepMate. All rights reserved.
          </div>
        </div>
      </div>
    `;

    const mailText = `Welcome to PrepMate, ${name}!\n\nYour verification code is: ${OTP}\nIt is valid for 15 minutes.\n\nIf the button/link doesn't work, copy-paste this URL:\n${verifyLink}\n\n— Team PrepMate`;

    const mailOptions = {
      from: process.env.SENDER_EMAIL,
      to: user.email,
      subject: "Welcome to PrepMate — Verify your account",
      text: mailText,
      html: mailHtml,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log("register - welcome+otp mail info:", info);

    // Return minimal user info so frontend can optimistically update UI
    const safeUser = {
      id: user._id,
      name: user.name,
      email: user.email,
      isAccountVerified: user.isAccountVerified,
      avatarUrl: user.avatarUrl || "",
      bio: user.bio || "",
      handles: user.handles || {},
    };

    return res.status(201).json({ success: true, user: safeUser });
  } catch (error) {
    console.error("Register error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: "Email and Password are required" });
  }

  try {
    const user = await loginmodel.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, message: "Invalid Email or Password" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid Email or Password" });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: JWT_EXPIRES });

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    // Return a lightweight user object for immediate UI personalization
    const safeUser = {
      id: user._id,
      name: user.name,
      email: user.email,
      isAccountVerified: user.isAccountVerified,
      avatarUrl: user.avatarUrl || "",
      bio: user.bio || "",
      handles: user.handles || {},
    };

    return res.json({ success: true, user: safeUser });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// the rest of your authController functions (logout, sendVerifyOtp, verifyEmail, isAuthenticated, sendResetOtp, resetPassword)
// remain unchanged — keep the code you already have below here (no modifications required).

export const logout = async (req, res) => {
  try {
    res.clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      path: "/",
    });

    return res.json({ success: true, message: "Successfully Logged Out" });
  } catch (error) {
    console.error("Logout error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const sendVerifyOtp = async (req, res) => {
  try {
    const { userId } = req.body;
    const user = await loginmodel.findById(userId);

    if (!user) return res.json({ success: false, message: "User not found" });
    if (user.isAccountVerified) return res.json({ success: false, message: "Account Already verified" });

    const OTP = String(Math.floor(100000 + Math.random() * 900000));
    user.verifyOtp = OTP;
    user.verifyOtpExpireAt = Date.now() + 15 * 60 * 1000; // 15 minutes

    await user.save();

    const mailOption = {
      from: process.env.SENDER_EMAIL,
      to: user.email,
      subject: "Account verification OTP",
      text: `Your OTP is ${OTP}. It is only valid for 15 minutes. Verify your account using this otp`,
    };

    await transporter.sendMail(mailOption);

    return res.json({ success: true, message: "Verification OTP sent on email" });
  } catch (error) {
    console.error("sendVerifyOtp error:", error);
    return res.json({ success: false, message: error.message });
  }
};

export const verifyEmail = async (req, res) => {
  const { userId, OTP } = req.body;
  if (!userId || !OTP) {
    return res.json({ success: false, message: "Missing Details" });
  }

  try {
    const user = await loginmodel.findById(userId);
    if (!user) {
      return res.json({ success: false, message: "User not found" });
    }

    if (!user.verifyOtp || user.verifyOtp !== OTP) {
      return res.json({ success: false, message: "Invalid OTP" });
    }

    if (user.verifyOtpExpireAt < Date.now()) {
      return res.json({ success: false, message: "OTP Expired" });
    }

    user.isAccountVerified = true;
    user.verifyOtp = "";
    user.verifyOtpExpireAt = 0;
    await user.save();

    return res.json({ success: true, message: "Account Verified" });
  } catch (error) {
    console.error("verifyEmail error:", error);
    return res.json({ success: false, message: error.message });
  }
};

export const isAuthenticated = async (req, res) => {
  try {
    // userAuth middleware will ensure req.userId is available
    if (!req.userId) return res.status(401).json({ success: false, message: "Not authorized" });
    return res.json({ success: true });
  } catch (error) {
    console.error("isAuthenticated error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const sendResetOtp = async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.json({ success: false, message: "Email is required" });
  }

  try {
    const user = await loginmodel.findOne({ email });
    if (!user) {
      return res.json({ success: false, message: "User does Not exist" });
    }

    const OTP = String(Math.floor(100000 + Math.random() * 900000));
    user.resetOtp = OTP;
    user.resetOtpExpireAt = Date.now() + 15 * 60 * 1000; // 15 minutes
    await user.save();

    const mailOption = {
      from: process.env.SENDER_EMAIL,
      to: user.email,
      subject: "Password Reset OTP",
      text: `Your OTP for resetting your password is ${OTP}. It is only valid for 15 minutes. Use this OTP to proceed with resetting your password`,
    };

    await transporter.sendMail(mailOption);
    return res.json({ success: true, message: "OTP sent to Email" });
  } catch (error) {
    console.error("sendResetOtp error:", error);
    return res.json({ success: false, message: error.message });
  }
};

export const resetPassword = async (req, res) => {
  const { email, OTP, newPassword } = req.body;
  if (!email || !OTP || !newPassword) {
    return res.json({ success: false, message: "All fields are mandatory" });
  }

  try {
    const user = await loginmodel.findOne({ email });
    if (!user) {
      return res.json({ success: false, message: "User not found" });
    }

    if (!user.resetOtp || user.resetOtp !== OTP) {
      return res.json({ success: false, message: "Invalid OTP" });
    }

    if (user.resetOtpExpireAt < Date.now()) {
      return res.json({ success: false, message: "OTP Expired" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, HASH_ROUNDS);
    user.password = hashedPassword;
    user.resetOtp = "";
    user.resetOtpExpireAt = 0;
    await user.save();

    return res.json({ success: true, message: "Password has been changed" });
  } catch (error) {
    console.error("resetPassword error:", error);
    return res.json({ success: false, message: error.message });
  }
};
