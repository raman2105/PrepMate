import { Router } from "express";
import userAuth from "../../middleware/userAuth.js";            // your existing middleware (CJS default import works)
import {
  listNotes, getNote, createNote, updateNote, deleteNote,
} from "../controllers/noteController.js";

const router = Router();

router.use(userAuth);                 // protect all
router.get("/", listNotes);
router.post("/", createNote);
router.get("/:id", getNote);
router.patch("/:id", updateNote);
router.delete("/:id", deleteNote);

export default router;
