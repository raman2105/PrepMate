import mongoose from "mongoose";

const noteSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true, required: true },
    title: { type: String, default: "Untitled", trim: true, maxlength: 200 },
    content: { type: String, default: "<p></p>" }, // HTML from editor
    tags: { type: [String], default: [] },
    pinned: { type: Boolean, default: false, index: true },
    archived: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

noteSchema.index({ userId: 1, pinned: -1, updatedAt: -1 });

const Note = mongoose.model("Note", noteSchema);
export default Note;
