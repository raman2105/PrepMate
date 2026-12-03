import mongoose from "mongoose";

const chatSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    plannerMemory: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({ stage: "idle", requirements: {} }),
      select: false,
    },
    title: {
      type: String,
      default: "New Chat",
      trim: true, maxlength: 120,
    },
  },
  { timestamps: true }
);

chatSessionSchema.index({userId:1, updatedAt:-1});
export default mongoose.model("ChatSession", chatSessionSchema);
