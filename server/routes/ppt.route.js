import express from "express";
import { verifyjwt } from "../middlewares/checkAuth.js";
import { generatePPT } from "../controllers/ppt.controller.js";

const router = express.Router();

// POST /api/ppt/generate — requires auth
router.post("/generate", verifyjwt, generatePPT);

export default router;
