import express from "express";
import { reportsController } from "./reports.controller.js";
import { requireAuth } from "../../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/generate", requireAuth, reportsController);

export default router;
