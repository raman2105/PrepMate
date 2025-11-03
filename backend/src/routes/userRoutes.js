// backend/src/routes/userRoutes.js
import express from "express";
import userAuth from "../../middleware/userAuth.js";

import {
  getUserData,
  updateProfile,
  removeAvatar,
  changePassword,
  deleteMe,
} from "../controllers/userController.js";
import upload from "../config/multerAvatar.js";

const userRouter = express.Router();

userRouter.get("/data", userAuth, getUserData);
userRouter.put("/update-profile", userAuth, upload.single("avatar"), updateProfile);
userRouter.post("/remove-avatar", userAuth, removeAvatar);
userRouter.post("/change-password", userAuth, changePassword);

// NEW: hard-delete the logged-in user and all owned data/files
userRouter.delete("/me", userAuth, deleteMe);

export default userRouter;
