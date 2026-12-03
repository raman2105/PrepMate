// server.js
import "dotenv/config";
import dns from "node:dns";
import mongoose from "mongoose";
import { rateLimit } from "express-rate-limit";
import savedRouter from "./routes/savedRoutes.js";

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
if (process.env.DNS_SERVERS) dns.setServers(process.env.DNS_SERVERS.split(",").map(s => s.trim()));

// --- CORS ---
const LOCAL_FRONTENDS = [
  "http://localhost:5173", // Vite dev
  "http://127.0.0.1:5173",
  "http://localhost:4173", // Vite preview
  "http://127.0.0.1:4173",
  ...(process.env.FRONTEND_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean),
];

app.use(
  cors({
    origin: (origin, cb) => {
      // Allow Postman / curl / server-side calls
      if (!origin) {
        cb(null, true);
        return;
      }

      // Allow local frontends
      if (LOCAL_FRONTENDS.includes(origin)) {
        cb(null, true);
        return;
      }

      // ✅ Allow Chrome Extensions
      if ((process.env.EXTENSION_ORIGINS || "").split(",").includes(origin)) {
        cb(null, true);
        return;
      }

      cb(new Error("CORS blocked for origin: " + origin));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);

// --- Body + cookies ---
app.disable("x-powered-by");
app.use((req,res,next) => { res.setHeader("X-Content-Type-Options", "nosniff"); if (!["GET","HEAD","OPTIONS"].includes(req.method) && req.get("Origin") && !LOCAL_FRONTENDS.includes(req.get("Origin")) && !(process.env.EXTENSION_ORIGINS || "").split(",").includes(req.get("Origin"))) return res.status(403).json({success:false,message:"Origin denied"}); next(); });
app.use("/api", rateLimit({windowMs:60000,limit:180}));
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
app.get("/health", (_req,res) => res.status(mongoose.connection.readyState === 1 ? 200 : 503).json({database: mongoose.connection.readyState === 1}));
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

app.use("/api/saved", savedRouter);
// --- Error handler ---
app.use((err, _req, res, _next) => {
  console.error(err.name, err.code || "");
  if (["ValidationError","CastError","MulterError"].includes(err.name)) return res.status(400).json({ok:false,success:false,error:"Invalid input",message:"Invalid input"});
  if (String(err?.message || "").startsWith("CORS blocked")) {
    return res.status(403).json({ ok: false, message: "CORS: Origin not allowed (local only)" });
  }
  res.status(500).json({ ok: false, message: "Server error" });
});

// --- Start ---
try {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error("MONGO_URI and JWT_SECRET (32+ characters) required");
  await connectDB();
  app.listen(PORT, () => {
  console.log(`✅ Server started on http://localhost:${PORT}`);
  console.log(`🌐 Allowed CORS origins: ${LOCAL_FRONTENDS.join(", ")}`);
  console.log(`📂 Serving uploads from: ${UPLOADS_DIR}`);
});

} catch (err) { console.error("Startup failed:", err.name, err.code || "", err.message?.replace(/mongodb(?:\+srv)?:\/\/[^\s]+/g,"[redacted URI]")); process.exit(1); }
