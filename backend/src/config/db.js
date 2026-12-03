import mongoose from "mongoose";
export async function connectDB() {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 15000 });
  await Promise.all(Object.values(mongoose.models).map(model => model.init()));
  console.log("MONGOOSE DB CONNECTED SUCCESSFULLY");
}
