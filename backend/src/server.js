// server.js
import dotenv from "dotenv";
dotenv.config();

import express from "express";
import path from "path";
import cors from "cors";
import cookieParser from "cookie-parser";

import { connectDB } from "./config/db.js";

// Routers
import homeroutes from "./routes/homeroutes.js";
import authRouter from "./routes/authRouter.js";
import userRouter from "./routes/userRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import feedbackRoutes from "./routes/feedbackRoutes.js";
import noteRoutes from "./routes/noteRoutes.js";
import portfolioRouter from "./routes/portfolio.routes.js";
import taskRouter from "./routes/taskRoutes.js"; 




const app = express();
const PORT = process.env.PORT || 5000;

// --- Connect Database ---
connectDB();

// --- CORS: Local dev only ---
const LOCAL_FRONTENDS = [
  "http://localhost:5173", // Vite dev
  "http://127.0.0.1:5173",
  "http://localhost:4173", // Vite preview
  "http://127.0.0.1:4173",
];

app.use(
  cors({
    origin(origin, cb) {
      // Allow tools like Postman / curl (no Origin)
      if (!origin) return cb(null, true);
      if (LOCAL_FRONTENDS.includes(origin)) return cb(null, true);
      return cb(new Error("CORS blocked for origin: " + origin));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// --- Body + cookies ---
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

// --- Static: /uploads ---
const UPLOADS_DIR = path.resolve(process.cwd(), "uploads");
app.use(
  "/uploads",
  express.static(UPLOADS_DIR, {
    dotfiles: "deny",
    fallthrough: true,
  })
);

// --- Health ---
app.get("/", (_req, res) => res.send("API Working (local)"));

// --- Routes ---
app.use("/", homeroutes);
app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);
app.use("/api/chat", chatRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/notes", noteRoutes);
app.use("/api/portfolio", portfolioRouter);
app.use("/api/tasks", taskRouter); 

// --- Error handler ---
app.use((err, _req, res, _next) => {
  console.error(err);
  if (String(err?.message || "").startsWith("CORS blocked")) {
    return res.status(403).json({ ok: false, message: "CORS: Origin not allowed (local only)" });
  }
  res.status(500).json({ ok: false, message: "Server error" });
});

// --- Start ---
app.listen(PORT, () => {
  console.log(`✅ Server started on http://localhost:${PORT}`);
  console.log(`🌐 Allowed CORS origins: ${LOCAL_FRONTENDS.join(", ")}`);
  console.log(`📂 Serving uploads from: ${UPLOADS_DIR}`);
});
