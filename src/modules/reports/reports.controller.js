import { generateReportPDF } from "./reports.service.js";
import fs from "fs";
import path from "path";

export async function reportsController(req, res) {
  try {
    // ✅ 1. Validar datos entrantes
    const { summary, monthly } = req.body;
    if (!summary) {
      return res.status(400).json({ error: "Faltan datos para generar el informe." });
    }

    // ✅ 2. Validar rol del usuario autenticado
    const userRole = req.user?.role || "UNKNOWN";
    const userEmail = req.user?.email || "desconocido";
    if (!["ADMIN", "EXEC"].includes(userRole)) {
      return res.status(403).json({ error: "Acceso denegado: rol no autorizado." });
    }

    console.log(`📊 Generando informe solicitado por: ${userRole} (${userEmail})`);
    console.log("📈 Datos recibidos:", {
      contacts: summary.contacts,
      deals: summary.deals?.total,
      tasks: summary.tasks?.total,
    });

    // ✅ 3. Generar PDF
    const pdfPath = await generateReportPDF({ summary, monthly });

    if (!pdfPath || !fs.existsSync(pdfPath)) {
      console.error("❌ No se encontró el archivo PDF generado:", pdfPath);
      return res.status(500).json({ error: "No se pudo generar el informe correctamente." });
    }

    // ✅ 4. Preparar nombre del archivo
    const fecha = new Date().toLocaleDateString("es-CL").replace(/\//g, "-");
    const filename = `Informe_DTCORES_${fecha}.pdf`;

    // ✅ 5. Configurar cabeceras HTTP para descarga
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    // ✅ 6. Enviar archivo en streaming
    const stream = fs.createReadStream(pdfPath);
    stream.pipe(res);

    stream.on("close", () => {
      try {
        fs.unlinkSync(pdfPath);
        console.log(`🧹 Archivo temporal eliminado: ${path.basename(pdfPath)}`);
      } catch (unlinkErr) {
        console.warn("⚠️ No se pudo eliminar el PDF temporal:", unlinkErr.message);
      }
    });

    // ✅ 7. Manejo de errores de lectura (si el cliente corta la descarga)
    stream.on("error", (err) => {
      console.error("⚠️ Error al transmitir PDF:", err.message);
      res.status(500).json({ error: "Error al transmitir el informe PDF." });
    });
  } catch (err) {
    console.error("❌ Error generando informe:", err);
    res.status(500).json({ error: "Error interno al generar el informe PDF." });
  }
}
