import dotenv from "dotenv";
dotenv.config();

import express from "express";
import homeroutes from "./routes/homeroutes.js";
import { connectDB } from "./config/db.js";

const app = express();
const PORT = process.env.PORT || 5000;

connectDB();

app.use("", homeroutes);

app.listen(PORT, () => {
  console.log(`Server Started on port: ${PORT}`);
});
