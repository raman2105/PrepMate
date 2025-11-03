// backend/src/routes/taskRoutes.js
import express from "express";
import userAuth from "../../middleware/userAuth.js";
import { listTasks, createTask, updateTask, deleteTask } from "../controllers/taskController.js";

const router = express.Router();

router.get("/", userAuth, listTasks);
router.post("/", userAuth, createTask);
router.patch("/:id", userAuth, updateTask);
router.delete("/:id", userAuth, deleteTask);

export default router;
