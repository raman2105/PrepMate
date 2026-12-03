// backend/src/models/taskModel.js
import mongoose from "mongoose";

const TaskSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    // Store date as YYYY-MM-DD string in user's local meaning
    date: { type: String, required: true, index: true },
    done: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

// Fast range queries by user + date
TaskSchema.index({ userId: 1, date: 1, createdAt: 1 });

TaskSchema.method("toClient", function () {
  return {
    id: this._id.toString(),
    title: this.title,
    date: this.date,
    done: this.done,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
});

export default mongoose.model("Task", TaskSchema);
