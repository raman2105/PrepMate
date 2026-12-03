import express from "express";
import { generateDoubtResponse } from "../../services/geminiService.js";
import {
  newChatSession,
  getAllSessions,
  getChatMessages,
  sendMessage,
  deleteChatSession,
  renameChatSession, // 👈 added
} from "../controllers/chatController.js";

import userAuth from "../../middleware/userAuth.js";

const router = express.Router();

// Protected routes
router.post("/new", userAuth, newChatSession);
router.get("/sessions", userAuth, getAllSessions);
router.get("/:sessionId/messages", userAuth, getChatMessages);
router.post("/send", userAuth, sendMessage);
router.patch("/:sessionId/rename", userAuth, renameChatSession); // 👈 new route
router.delete("/:sessionId/delete", userAuth, deleteChatSession);
router.post("/quick", userAuth, async (req, res) => {
  const { message } = req.body || {};
  if (typeof message !== "string" || !message.trim() || message.length > 16000) {
    return res.status(400).json({ error: "Enter a question of up to 16000 characters." });
  }
  try {
    const reply = await generateDoubtResponse(message.trim());
    return res.json({ reply });
  } catch (err) {
    const status = err?.status === 429 ? 429 : 502;
    return res.status(status).json({ error: status === 429 ? "AI rate limit reached. Try again later." : "AI response unavailable. Try again." });
  }
});

export default router;
