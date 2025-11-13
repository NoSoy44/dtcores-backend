import express from "express";
import { prisma } from "../../db/index.js";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import {
  boardController,
  createController,
  updateController,
  deleteController,
  moveController,
} from "./deals.controller.js";

const router = express.Router();

// ✅ Protege todas las rutas
router.use(requireAuth);

router.get("/board", boardController);
router.post("/", createController);
router.put("/:id", updateController);
router.delete("/:id", deleteController);
router.post("/:id/move", moveController);

// ✅ Nueva ruta: obtener lista de deals
router.get("/", requireAuth, async (req, res) => {
  try {
    const { q = "", page = 1, pageSize = 100 } = req.query;
    const where = {
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { notes: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(req.user.role === "ADMIN" ? {} : { ownerId: req.user.sub }),
    };

    const [items, total] = await Promise.all([
      prisma.deal.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (Number(page) - 1) * Number(pageSize),
        take: Number(pageSize),
        select: {
          id: true,
          title: true,
          amount: true,
          stage: true,
          createdAt: true,
          contact: { select: { id: true, name: true } },
        },
      }),
      prisma.deal.count({ where }),
    ]);

    res.json({
      items,
      total,
      page: Number(page),
      pageSize: Number(pageSize),
    });
  } catch (err) {
    console.error("❌ Error al listar deals:", err);
    res.status(500).json({ message: "Error al listar deals" });
  }
});


export default router;
