// backend/src/controllers/userController.js
import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import loginmodel from "../models/loginmodel.js";
import Note from "../models/noteModel.js";
import ChatSession from "../models/chatSessionModel.js";
import Message from "../models/messageModel.js";
import Portfolio from "../models/portfolio.js";
import { AVATAR_DIR } from "../config/multerAvatar.js";
import SavedItem from "../models/savedItem.js";
import Task from "../models/taskModel.js";


const HASH_ROUNDS = 12;

const makeAvatarUrl = (filename, req) => {
  if (!filename) return "";
  const base = process.env.BACKEND_URL || `${req.protocol}://${req.get("host")}`;
  return `${base}/uploads/avatars/${filename}`;
};

export const getUserData = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) return res.status(401).json({ success: false, message: "Not authorized" });

    const user = await loginmodel.findById(userId).lean();
    if (!user) return res.status(404).json({ success: false, message: "User Not found" });

    return res.json({
      success: true,
      userData: {
        id: user._id,
        name: user.name,
        email: user.email,
        isAccountVerified: user.isAccountVerified,
        avatarUrl: user.avatarUrl || "",
        bio: user.bio || "",
        handles: user.handles || {},
      },
    });
  } catch (error) {
    console.error("getUserData error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) return res.status(401).json({ success: false, message: "Not authorized" });

    const user = await loginmodel.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    // textual fields
    if (req.body.name) user.name = req.body.name;
    if (typeof req.body.bio !== "undefined") user.bio = req.body.bio;

    if (req.body.handles) {
      try {
        user.handles = JSON.parse(req.body.handles);
      } catch (e) {
        // ignore parsing errors and keep previous handles
      }
    }

    // avatar file handling (multer attaches file to req.file)
    if (req.file) {
      // remove old local avatar
      if (user.avatarUrl && user.avatarUrl.includes("/uploads/avatars/")) {
        const prev = path.basename(user.avatarUrl);
        const prevPath = path.join(AVATAR_DIR, prev);
        fs.unlink(prevPath, (err) => {
          if (err) {
            console.warn("Failed to remove previous avatar:", err.message);
          }
        });
      }
      user.avatarUrl = makeAvatarUrl(req.file.filename, req);
    }

    await user.save();

    return res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        isAccountVerified: user.isAccountVerified,
        avatarUrl: user.avatarUrl || "",
        bio: user.bio || "",
        handles: user.handles || {},
      },
      message: "Profile updated",
    });
  } catch (err) {
    console.error("updateProfile:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const removeAvatar = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) return res.status(401).json({ success: false, message: "Not authorized" });

    const user = await loginmodel.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    if (user.avatarUrl && user.avatarUrl.includes("/uploads/avatars/")) {
      const filename = path.basename(user.avatarUrl);
      const filePath = path.join(AVATAR_DIR, filename);
      fs.unlink(filePath, (err) => {
        if (err) console.warn("removeAvatar: unlink failed:", err.message);
      });
    }

    user.avatarUrl = "";
    await user.save();

    return res.json({ success: true, message: "Avatar removed" });
  } catch (err) {
    console.error("removeAvatar:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const changePassword = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) return res.status(401).json({ success: false, message: "Not authorized" });

    const { currentPassword, newPassword } = req.body;
    if (typeof currentPassword !== "string" || typeof newPassword !== "string" || newPassword.length < 8 || Buffer.byteLength(newPassword) > 72) return res.status(400).json({ success: false, message: "Missing fields" });

    const user = await loginmodel.findById(userId).select("+password");
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) return res.status(401).json({ success: false, message: "Current password incorrect" });

    const hashed = await bcrypt.hash(newPassword, HASH_ROUNDS);
    user.password = hashed;
    user.passwordChangedAt = new Date();
    user.sessionVersion += 1;
    await user.save();

    return res.json({ success: true, message: "Password updated" });
  } catch (err) {
    console.error("changePassword:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

/* ---------------------- HARD DELETE ---------------------- */

const rmrfIfExists = async (targetPath) => {
  try {
    await fs.promises.rm(targetPath, { recursive: true, force: true });
  } catch (e) {
    // ignore
  }
};

const unlinkIfExists = async (filePath) => {
  try {
    await fs.promises.unlink(filePath);
  } catch (e) {
    // ignore
  }
};

export const deleteMe = async (req, res) => {
  const userId = req.userId;
  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({ success: false, message: "Invalid user" });
  }

  try {
    const user = await loginmodel.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    const sessions = await ChatSession.find({userId}).distinct("_id");
    await Message.deleteMany({sessionId:{$in:sessions}});
    // 1) Delete DB docs owned by user
    await Promise.all([
      Note.deleteMany({ userId }),
      ChatSession.deleteMany({ userId }),
      SavedItem.deleteMany({ userId }),
      Portfolio.deleteMany({ userId }),
      Task.deleteMany({ userId }), // 👈 add this line
      // If you have Feedback tied to user, include it here:
      // Feedback.deleteMany({ userId }),
    ]);

    // 2) Remove avatar file (if local)
    if (user.avatarUrl && user.avatarUrl.includes("/uploads/avatars/")) {
      const avatarName = path.basename(user.avatarUrl);
      const avatarPath = path.join(AVATAR_DIR, avatarName);
      await unlinkIfExists(avatarPath);
    }

    // 3) Remove portfolio files/folders if you store local path on each entry
    //    (We already deleted Portfolio docs; now try to remove physical files based on a common folder)
    // Common pattern: uploads/portfolio/<userId>/*
    const projectRoot = path.resolve(process.cwd());
    await rmrfIfExists(path.join(projectRoot, "uploads", String(userId)));

    // 4) Remove any workspace data for this user (ParsePilot-like)
    await rmrfIfExists(path.join(projectRoot, "data", "users", String(userId)));

    // 5) Finally, delete the user
    await loginmodel.findByIdAndDelete(userId);

    // 6) Clear auth cookie
    res.clearCookie("token", {
      httpOnly: true,
      sameSite: "lax",
      secure: false, // set true in production with HTTPS
      path: "/",
    });

    return res.status(200).json({ success: true, message: "Account and all data permanently deleted" });
  } catch (err) {
    console.error("[deleteMe] error:", err);
    return res.status(500).json({ success: false, message: "Failed to delete account" });
  }
};
