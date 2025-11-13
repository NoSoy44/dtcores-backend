import express from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import {
  listController,
  getController,
  createController,
  updateController,
  deleteController,
} from "./contacts.controller.js";

const router = express.Router();

// Todas las rutas de contactos requieren token JWT
router.use(requireAuth);

router.get("/", listController);
router.get("/:id", getController);
router.post("/", createController);
router.put("/:id", updateController);
router.delete("/:id", deleteController);

export default router;
