import ChatSession from "../models/chatSessionModel.js";
import Message from "../models/messageModel.js";
import { generateSessionResponse } from "../../services/geminiService.js";

/**
 * Create a new chat session
 * POST /api/chat/new
 */
export const newChatSession = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    // Enforce max 10 sessions per user (delete oldest)
    const count = await ChatSession.countDocuments({ userId });
    if (count >= 10) {
      const oldest = await ChatSession.find({ userId })
        .sort({ updatedAt: 1 })
        .limit(1);
      if (oldest[0]) {
        await Message.deleteMany({ sessionId: oldest[0]._id });
        await ChatSession.findByIdAndDelete(oldest[0]._id);
      }
    }

    const sessionNumber = count + 1;
    const session = await ChatSession.create({
      userId,
      title: `Session ${sessionNumber}`,
    });

    return res.status(201).json(session);
  } catch (err) {
    console.error("Error creating chat session:", err);
    return res.status(500).json({ error: "Failed to create chat session" });
  }
};

/**
 * Get all chat sessions for logged-in user
 * GET /api/chat/sessions
 */
export const getAllSessions = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const sessions = await ChatSession.find({ userId }).sort({ updatedAt: -1 });
    return res.json(sessions);
  } catch (err) {
    console.error("Error fetching chat sessions:", err);
    return res.status(500).json({ error: "Failed to fetch sessions" });
  }
};

/**
 * Get all messages for a session
 * GET /api/chat/:sessionId/messages
 */
export const getChatMessages = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const { sessionId } = req.params;
    const session = await ChatSession.findById(sessionId);

    if (!session || String(session.userId) !== String(userId)) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const messages = await Message.find({ sessionId }).sort({ createdAt: 1 });
    return res.json(messages);
  } catch (err) {
    console.error("Error fetching chat messages:", err);
    return res.status(500).json({ error: "Failed to fetch messages" });
  }
};

/**
 * Send user message and get Gemini response
 * POST /api/chat/send
 */
export const sendMessage = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const { sessionId, message } = req.body;
    if (!sessionId || typeof message !== "string" || !message.trim() || message.length > 16000)
      return res.status(400).json({ error: "Missing sessionId or message" });

    const session = await ChatSession.findById(sessionId).select("+plannerMemory");
    if (!session || String(session.userId) !== String(userId)) {
      return res.status(403).json({ error: "Forbidden" });
    }

    await Message.create({ sessionId, role: "user", text: message });

    const recentMessages = await Message.find({ sessionId })
      .sort({ createdAt: -1, _id: -1 })
      .limit(10)
      .lean();

    const context = recentMessages.reverse().map((m) => ({
      role: m.role,
      text: m.text,
    }));

    const { reply, memory } = await generateSessionResponse(context, session.plannerMemory);

    const botMessage = await Message.create({
      sessionId,
      role: "assistant",
      text: reply,
    });

    await ChatSession.findByIdAndUpdate(sessionId, { plannerMemory: memory, updatedAt: new Date() });

    return res.json({ reply: botMessage.text });
  } catch (err) {
    console.error("Error in sendMessage:", err);
    return res.status(500).json({ error: "Failed to send message" });
  }
};

/**
 * Rename a chat session
 * PATCH /api/chat/:sessionId/rename
 */
export const renameChatSession = async (req, res) => {
  try {
    const userId = req.userId;
    const { sessionId } = req.params;
    const { title } = req.body;

    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    if (!title) return res.status(400).json({ error: "Title required" });

    const session = await ChatSession.findOneAndUpdate(
      { _id: sessionId, userId },
      { title },
      { new: true, runValidators: true }
    );

    if (!session) return res.status(404).json({ error: "Session not found" });

    return res.json({ success: true, session });
  } catch (err) {
    console.error("Error renaming chat session:", err);
    return res.status(500).json({ error: "Failed to rename session" });
  }
};

/**
 * Delete a chat session
 * DELETE /api/chat/:sessionId/delete
 */
export const deleteChatSession = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const { sessionId } = req.params;

    const session = await ChatSession.findById(sessionId);
    if (!session || String(session.userId) !== String(userId)) {
      return res.status(403).json({ error: "Forbidden" });
    }

    await Message.deleteMany({ sessionId });
    await ChatSession.findByIdAndDelete(sessionId);

    return res.json({ success: true });
  } catch (err) {
    console.error("Error deleting chat session:", err);
    return res.status(500).json({ error: "Failed to delete session" });
  }
};
