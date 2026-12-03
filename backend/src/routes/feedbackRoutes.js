import express from "express";
import userAuth from "../../middleware/userAuth.js";
import {rateLimit} from "express-rate-limit";
import {randomUUID} from "node:crypto";
import multer from "multer";
import path from "path";
import fs from "fs";
import { submitFeedback } from "../controllers/feedbackController.js";

const router = express.Router();

// ensure uploads folder exists
const uploadDir = path.resolve("uploads/feedback");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// storage engine
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, randomUUID() + ".bin"),
});

// accept up to 4 files of ≤ 5 MB each
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 4 },
});

// POST /api/feedback
router.post("/", userAuth, rateLimit({windowMs:3600000,limit:5}), upload.array("files", 4), submitFeedback);

export default router;
