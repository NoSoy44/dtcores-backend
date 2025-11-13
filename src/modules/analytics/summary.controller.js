// src/modules/analytics/summary.controller.js
import { getSummary, getMonthlySummary } from "./summary.service.js";

export async function summaryController(req, res) {
  try {
    const { sub, role } = req.user; // ✅ usa sub (del token)
    const data = await getSummary({ userId: sub, role });
    res.json(data);
  } catch (err) {
    console.error("❌ Error al obtener resumen:", err);
    res.status(500).json({ error: "Error al obtener resumen" });
  }
}

export async function monthlySummaryController(req, res) {
  try {
    const { sub, role } = req.user;
    const data = await getMonthlySummary({ userId: sub, role });
    res.json(data);
  } catch (err) {
    console.error("❌ Error en resumen mensual:", err);
    res.status(500).json({ error: "Error al obtener resumen mensual" });
  }
}
