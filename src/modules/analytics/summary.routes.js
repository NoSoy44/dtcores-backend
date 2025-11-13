import express from "express";
import { summaryController, monthlySummaryController } from "./summary.controller.js";
import { requireAuth } from "../../middlewares/auth.middleware.js";

const router = express.Router();

router.get("/", requireAuth, summaryController);
router.get("/monthly", requireAuth, monthlySummaryController);

export default router;
