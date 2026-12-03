// models/Portfolio.js
import mongoose from "mongoose";

const PortfolioSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true, required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    type: { type: String, enum: ["url", "file"], required: true },
    url: { type: String, required: true },      // public URL to open/preview
    mime: { type: String },                     // set for files
    path: { type: String },                     // server path for files
  },
  { timestamps: true }
);

PortfolioSchema.index({userId:1,createdAt:-1});
// ensure the API returns { id } instead of { _id }
PortfolioSchema.method("toClient", function () {
  return {
    id: this._id.toString(),
    title: this.title,
    type: this.type,
    url: this.url,
    mime: this.mime || null,
    createdAt: this.createdAt,
  };
});

export default mongoose.model("Portfolio", PortfolioSchema);
