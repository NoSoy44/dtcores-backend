// src/modules/deals/deals.controller.js
import {
    getBoard,
    createDeal,
    updateDeal,
    deleteDeal,
    moveDeal,
  } from "./deals.service.js";
  
  /** 📋 Obtener el tablero completo del usuario */
  export async function boardController(req, res) {
    try {
      const data = await getBoard({ userId: req.user.sub });
      res.json(data);
    } catch (err) {
      console.error("Error en boardController:", err);
      res.status(400).json({ message: err.message || "Error al cargar tablero" });
    }
  }
  
  /** ➕ Crear nueva oportunidad */
  export async function createController(req, res) {
    try {
      const data = await createDeal({
        userId: req.user.sub,
        data: req.body || {},
      });
      res.status(201).json(data);
    } catch (err) {
      console.error("Error en createController:", err);
      res
        .status(400)
        .json({ message: err.message || "Error al crear oportunidad" });
    }
  }
  
  /** ✏️ Actualizar una oportunidad existente */
  export async function updateController(req, res) {
    try {
      const data = await updateDeal({
        userId: req.user.sub,
        id: req.params.id,
        data: req.body || {},
      });
      res.json(data);
    } catch (err) {
      console.error("Error en updateController:", err);
      res
        .status(400)
        .json({ message: err.message || "Error al actualizar oportunidad" });
    }
  }
  
  /** 🗑️ Eliminar una oportunidad */
  export async function deleteController(req, res) {
    try {
      const data = await deleteDeal({
        userId: req.user.sub,
        id: req.params.id,
      });
      res.json(data);
    } catch (e) {
      console.error("Error en deleteController:", e);
      res.status(400).json({ message: e.message || "Error al eliminar oportunidad" });
    }
  }
  
  
  /** 🔀 Mover oportunidad entre columnas */
  export async function moveController(req, res) {
    try {
      const { toStage, toIndex } = req.body || {};
      if (!toStage || typeof toIndex !== "number") {
        return res
          .status(400)
          .json({ message: "toStage y toIndex son requeridos" });
      }
  
      const data = await moveDeal({
        userId: req.user.sub,
        id: req.params.id,
        toStage,
        toIndex: Number(toIndex),
      });
  
      res.json(data);
    } catch (err) {
      console.error("Error en moveController:", err);
      res
        .status(400)
        .json({ message: err.message || "Error al mover oportunidad" });
    }
  }
  