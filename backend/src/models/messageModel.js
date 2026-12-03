import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ChatSession",
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },
    text: {
      type: String,
      required: true,
      trim: true, maxlength: 100000,
    },
  },
  { timestamps: true }
);

messageSchema.index({sessionId:1,createdAt:1,_id:1});
export default mongoose.model("Message", messageSchema);
