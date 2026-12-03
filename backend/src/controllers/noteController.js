import Note from "../models/noteModel.js";

const MAX_NOTES_PER_USER = 10;
const MAX_NOTE_SIZE_BYTES = 200 * 1024;

const byteLen = (str = "") =>
  new TextEncoder().encode(typeof str === "string" ? str : JSON.stringify(str)).length;

export const listNotes = async (req, res, next) => {
  try {
    const { q = "" } = req.query;
    const where = { userId: req.userId };
    if (typeof q !== "string" || q.length > 200) return res.status(400).json({error:"Invalid search"});
    const literal = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (q) where.$or = [{ title: new RegExp(literal, "i") }, { content: new RegExp(literal, "i") }];
    const notes = await Note.find(where).sort({ pinned: -1, updatedAt: -1 });
    res.json({ items: notes });
  } catch (e) { next(e); }
};

export const getNote = async (req, res, next) => {
  try {
    const note = await Note.findOne({ _id: req.params.id, userId: req.userId });
    if (!note) return res.status(404).json({ error: "Not found" });
    res.json({ note });
  } catch (e) { next(e); }
};

export const createNote = async (req, res, next) => {
  try {
    const count = await Note.countDocuments({ userId: req.userId });
    if (count >= MAX_NOTES_PER_USER)
      return res.status(409).json({ error: `Limit ${MAX_NOTES_PER_USER} reached` });

    const { title = "Untitled", content = "<p></p>", tags = [] } = req.body || {};
    if (byteLen(content) > MAX_NOTE_SIZE_BYTES)
      return res.status(413).json({ error: "Note too large (200KB max)" });

    const note = await Note.create({ userId: req.userId, title, content, tags });
    res.status(201).json({ note });
  } catch (e) { next(e); }
};

export const updateNote = async (req, res, next) => {
  try {
    const allowed = ["title", "content", "tags", "pinned", "archived"];
    const update = {};
    for (const k of allowed) if (k in req.body) update[k] = req.body[k];

    if (update.content && byteLen(update.content) > MAX_NOTE_SIZE_BYTES)
      return res.status(413).json({ error: "Note too large (200KB max)" });

    const note = await Note.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: update },
      { new: true, runValidators: true }
    );
    if (!note) return res.status(404).json({ error: "Not found" });
    res.json({ note });
  } catch (e) { next(e); }
};

export const deleteNote = async (req, res, next) => {
  try {
    const result = await Note.deleteOne({ _id: req.params.id, userId: req.userId });
    if (!result.deletedCount) return res.status(404).json({ error: "Not found" });
    res.json({ ok: true });
  } catch (e) { next(e); }
};
