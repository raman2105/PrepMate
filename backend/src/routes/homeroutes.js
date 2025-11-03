import express from "express";
import { aboutus, getstarted, homepage, privacy } from "../controllers/homeroute.js";

const router = express.Router();

router.get("/home", homepage );

router.get("/signup", getstarted);

router.get("/aboutus", aboutus);

router.get("/privacy", privacy);

export default router;
 

//



