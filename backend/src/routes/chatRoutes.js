import express from "express";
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

export default router;
