// routes/portfolio.routes.js
import { Router } from "express";
import multer from "multer";
import path from "node:path";
import fs from "node:fs/promises";
import { randomUUID } from "node:crypto";
import slugify from "slugify";
import Portfolio from "../models/portfolio.js";
import userAuth from "../../middleware/userAuth.js";

const router = Router();

// ---- config ----
const MAX_ITEMS_PER_USER = 4;
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME_PREFIXES = ["image/", "application/pdf"];
const UPLOADS_ROOT = path.resolve(process.cwd(), "uploads"); // backend/uploads

// Multer: store in memory first; we decide the path then write ourselves (gives us full control)
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_FILE_SIZE } });

// helpers
const ensureDir = async (dir) => { await fs.mkdir(dir, { recursive: true }); };
const safeSlug = (s) =>
  slugify(s, { lower: true, strict: true, trim: true }).slice(0, 60) || "untitled";

const userDirFor = (userId, title) => {
  const slug = safeSlug(title);
  return path.join(UPLOADS_ROOT, userId.toString(), slug);
};

const publicUrlFor = (absFilePath) => {
  // expose under /uploads
  const rel = path.relative(UPLOADS_ROOT, absFilePath).split(path.sep).join("/");
  return `/uploads/${rel}`;
};

const pickFields = (doc) => doc.toClient();

// ---- routes ----
router.use(userAuth);

// GET /list
router.get("/list", async (req, res) => {
  const items = await Portfolio.find({ userId: req.userId }).sort({ createdAt: -1 }).limit(10);
  res.json({ ok: true, data: items.map(pickFields) });
});

// POST /add-url
router.post("/add-url", async (req, res) => {
  const { title, url } = req.body || {};
  if (!title?.trim() || !url?.trim()) {
    return res.status(400).json({ ok: false, message: "Title and URL are required." });
  }

  const count = await Portfolio.countDocuments({ userId: req.userId });
  if (count >= MAX_ITEMS_PER_USER) {
    return res.status(400).json({ ok: false, message: "You can only add up to 4 portfolio items." });
  }

  // simple URL sanity
  try { if (!["http:","https:"].includes(new URL(url).protocol)) throw new Error(); } catch { return res.status(400).json({ ok: false, message: "Invalid URL." }); }

  const created = await Portfolio.create({
    userId: req.userId,
    title: title.trim(),
    type: "url",
    url: url.trim(),
  });

  res.json({ ok: true, data: created.toClient() });
});

// POST /upload  (multipart)
router.post("/upload", upload.single("file"), async (req, res) => {
  const title = (req.body?.title || "").trim();
  const file = req.file;

  if (!title) return res.status(400).json({ ok: false, message: "Title is required." });
  if (!file) return res.status(400).json({ ok: false, message: "File is required." });

  const count = await Portfolio.countDocuments({ userId: req.userId });
  if (count >= MAX_ITEMS_PER_USER) {
    return res.status(400).json({ ok: false, message: "You can only add up to 4 portfolio items." });
  }

  const mimeType = file.mimetype;
  if (!(["image/png","image/jpeg","image/webp"].includes(mimeType) || mimeType === "application/pdf")) {
    return res.status(400).json({ ok: false, message: "Only images or PDFs are allowed." });
  }

  const dir = userDirFor(req.userId, title);
  await ensureDir(dir);

  const baseName = safeSlug(path.parse(file.originalname).name);
  const ext = ({"image/png":"png","image/jpeg":"jpg","image/webp":"webp","application/pdf":"pdf"})[mimeType];
  const fileName = `${randomUUID()}-${baseName}.${ext}`;
  const absPath = path.join(dir, fileName);

  await fs.writeFile(absPath, file.buffer);

  const publicUrl = publicUrlFor(absPath);

  const created = await Portfolio.create({
    userId: req.userId,
    title,
    type: "file",
    url: publicUrl,
    mime: mimeType,
    path: absPath, // server path for deletion
  });

  res.json({ ok: true, data: created.toClient() });
});

// DELETE /:id
router.delete("/:id", async (req, res) => {
  const { id } = req.params;

  const doc = await Portfolio.findOne({ _id: id, userId: req.userId });
  if (!doc) return res.status(404).json({ ok: false, message: "Not found." });

  if (doc.type === "file" && doc.path) {
    // best-effort delete
    try { await fs.unlink(doc.path); } catch { /* ignore */ }
    // optional: clean up empty directories
    try { await fs.rmdir(path.dirname(doc.path)); } catch { /* ignore if not empty */ }
  }

  await doc.deleteOne();
  res.json({ ok: true });
});

export default router;
