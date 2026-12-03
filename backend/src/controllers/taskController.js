// backend/src/controllers/taskController.js
import Task from "../models/taskModel.js";

const isYYYYMMDD = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s;

export const listTasks = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) return res.status(401).json({ success: false, message: "Not authorized" });

    const { from, to } = req.query;

    const q = { userId };
    if (from && to) {
      if (!isYYYYMMDD(from) || !isYYYYMMDD(to)) {
        return res.status(400).json({ success: false, message: "Invalid date range" });
      }
      q.date = { $gte: from, $lte: to };
    } else if (from) {
      if (!isYYYYMMDD(from)) return res.status(400).json({ success: false, message: "Invalid 'from' date" });
      q.date = { $gte: from };
    } else if (to) {
      if (!isYYYYMMDD(to)) return res.status(400).json({ success: false, message: "Invalid 'to' date" });
      q.date = { $lte: to };
    }

    const docs = await Task.find(q).sort({ date: 1, createdAt: 1 }).lean();
    return res.json({ success: true, tasks: docs.map((d) => ({
      id: String(d._id),
      title: d.title,
      date: d.date,
      done: d.done,
      createdAt: d.createdAt,
      updatedAt: d.updatedAt,
    })) });
  } catch (e) {
    console.error("[listTasks] error:", e);
    return res.status(500).json({ success: false, message: "Failed to list tasks" });
  }
};

export const createTask = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) return res.status(401).json({ success: false, message: "Not authorized" });

    let { title, date } = req.body;
    title = typeof title === "string" ? title.trim() : "";

    if (!title || !date) return res.status(400).json({ success: false, message: "Missing title or date" });
    if (!isYYYYMMDD(date)) return res.status(400).json({ success: false, message: "Date must be YYYY-MM-DD" });

    const doc = await Task.create({ userId, title, date, done: false });
    return res.status(201).json({ success: true, task: doc.toClient() });
  } catch (e) {
    console.error("[createTask] error:", e);
    return res.status(500).json({ success: false, message: "Failed to create task" });
  }
};

export const updateTask = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) return res.status(401).json({ success: false, message: "Not authorized" });

    const { id } = req.params;
    const patch = {};
    if (typeof req.body.title === "string") patch.title = req.body.title.trim();
    if (typeof req.body.done === "boolean") patch.done = req.body.done;

    const doc = await Task.findOneAndUpdate({ _id: id, userId }, { $set: patch }, { new: true, runValidators: true });
    if (!doc) return res.status(404).json({ success: false, message: "Task not found" });

    return res.json({ success: true, task: doc.toClient() });
  } catch (e) {
    console.error("[updateTask] error:", e);
    return res.status(500).json({ success: false, message: "Failed to update task" });
  }
};

export const deleteTask = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) return res.status(401).json({ success: false, message: "Not authorized" });

    const { id } = req.params;
    const doc = await Task.findOneAndDelete({ _id: id, userId });
    if (!doc) return res.status(404).json({ success: false, message: "Task not found" });

    return res.json({ success: true });
  } catch (e) {
    console.error("[deleteTask] error:", e);
    return res.status(500).json({ success: false, message: "Failed to delete task" });
  }
};
