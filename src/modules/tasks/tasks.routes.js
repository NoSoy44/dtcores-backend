import { Router } from "express";
import {
  listController,
  createController,
  updateController,
  deleteController,
} from "./tasks.controller.js";
import { requireAuth } from "../../middlewares/auth.middleware.js";

export const router = Router();

router.use(requireAuth); // ✅ protege todas las rutas

router.get("/", listController);
router.post("/", createController);
router.put("/:id", updateController);
router.delete("/:id", deleteController);
