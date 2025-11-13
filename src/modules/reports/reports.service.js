// src/modules/reports/reports.service.js
import { ChartJSNodeCanvas } from "chartjs-node-canvas";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import fs from "fs";
import path from "path";

// 🎨 Paleta y estilos base
const PAGE_BG = [15, 23, 42];        // #0f172a
const ACCENT = [34, 197, 94];        // #22c55e
const TEXT = [255, 255, 255];
const TEXT_MID = [220, 220, 220];
const GRID = "#334155";

const width = 800;
const height = 400;

// 🎨 Config global Chart.js (solo se usa en páginas posteriores)
const chartJSNodeCanvas = new ChartJSNodeCanvas({
  width,
  height,
  backgroundColour: "#0f172a",
  chartCallback: (ChartJS) => {
    ChartJS.defaults.color = "#f1f5f9";
    ChartJS.defaults.font.family = "Helvetica";
    ChartJS.defaults.plugins.legend.labels.color = "#f1f5f9";
    ChartJS.defaults.borderColor = GRID;
  },
});

// Helpers PDF
function darkPage(pdf) {
  const w = pdf.internal.pageSize.getWidth();
  const h = pdf.internal.pageSize.getHeight();
  pdf.setFillColor(...PAGE_BG);
  pdf.rect(0, 0, w, h, "F");
}

function sectionTitle(pdf, text, y = 25) {
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(18);
  pdf.setTextColor(...TEXT);
  pdf.text(text, 20, y);
}

function bodyText(pdf, text, y, maxWidth) {
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(11);
  pdf.setTextColor(...TEXT_MID);
  pdf.text(text, 20, y, { maxWidth, align: "justify" });
}

// 🧾 Función principal
export async function generateReportPDF(payload) {
  const { summary, monthly = [] } = payload || {};
  const { contacts = 0, deals = {}, tasks = {} } = summary || {};
  const { byStatus = {}, total: tasksTotal = 0 } = tasks || {};
  const { active = 0, totalAmount = 0, byStage = {} } = deals || {};

  const pdf = new jsPDF("p", "mm", "a4");
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const fecha = new Date().toLocaleDateString("es-CL", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // =========== 🟩 PORTADA ===========
  darkPage(pdf);
  pdf.setTextColor(...TEXT);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(26);
  pdf.text("INFORME DE RENDIMIENTO", 20, 70);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(16);
  pdf.text("Dashboard General — DTCORES", 20, 85);
  pdf.setFontSize(12);
  pdf.text(`Generado el ${fecha}`, 20, 95);

  pdf.setDrawColor(...ACCENT);
  pdf.setLineWidth(1.5);
  pdf.line(20, 105, pageWidth - 20, 105);

  pdf.setFontSize(11);
  pdf.setTextColor(200);
  pdf.text(
    "Este documento presenta un resumen integral de actividad y rendimiento (métricas, tendencias y análisis visual).",
    20,
    120,
    { maxWidth: pageWidth - 40 }
  );

  // =========== 🧭 EXECUTIVE SUMMARY (solo texto + KPIs) ===========
  pdf.addPage();
  darkPage(pdf);

  // Banda lateral decorativa
  pdf.setFillColor(...ACCENT);
  pdf.rect(0, 0, 6, pageHeight, "F");

  // Título
  pdf.setTextColor(...ACCENT);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(20);
  pdf.text("Executive Summary", 20, 30);
  pdf.setDrawColor(...ACCENT);
  pdf.setLineWidth(0.8);
  pdf.line(20, 33, pageWidth - 20, 33);

  // KPIs principales (dos columnas)
  const kpiData = [
    ["Contactos registrados", contacts],
    ["Oportunidades activas", active],
    ["Monto total ($)", (totalAmount || 0).toLocaleString("es-CL")],
    ["Tareas totales", tasksTotal],
    ["Completadas", byStatus.completed || 0],
    ["En progreso", byStatus.in_progress || 0],
  ];

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(12);
  pdf.setTextColor(...TEXT);
  let startY = 45;

  for (let i = 0; i < kpiData.length; i++) {
    const [label, value] = kpiData[i];
    const colX = i % 2 === 0 ? 25 : pageWidth / 2 + 5;
    const rowY = startY + Math.floor(i / 2) * 18;

    pdf.setFont("helvetica", "bold");
    pdf.text(`${label}:`, colX, rowY);
    pdf.setFont("helvetica", "normal");
    pdf.text(String(value), colX + 80, rowY);
  }

  // Línea divisoria
  let y = startY + Math.ceil(kpiData.length / 2) * 18 + 8;
  pdf.setDrawColor(60, 80, 100);
  pdf.line(20, y, pageWidth - 20, y);
  y += 10;

  // Texto interpretativo extendido
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(11);
  pdf.setTextColor(...TEXT_MID);
  pdf.text(
    `El resumen ejecutivo ofrece una visión global de los indicadores clave de rendimiento (KPI) de DTCORES. 
Cada métrica refleja aspectos esenciales del funcionamiento organizacional: 
- Los contactos registrados muestran el alcance comercial y la capacidad de prospección.  
- Las oportunidades activas representan la salud del embudo de ventas.  
- El monto total refleja el volumen financiero gestionado.  
- Las tareas totales y completadas permiten medir la eficiencia operativa y la productividad del equipo.

Este análisis resume el estado general del negocio en un formato claro y orientado a la toma de decisiones estratégicas.`,
    20,
    y + 5,
    { maxWidth: pageWidth - 40, align: "justify" }
  );

  // =========== 📊 KPIs (Tabla) ===========
  pdf.addPage();
  darkPage(pdf);
  pdf.setTextColor(...ACCENT);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(18);
  pdf.text("Resumen de indicadores clave", 20, 25);

  autoTable(pdf, {
    startY: 35,
    head: [["Métrica", "Valor"]],
    body: [
      ["Contactos registrados", contacts || 0],
      ["Oportunidades activas", active || 0],
      ["Monto total ($)", (totalAmount || 0).toLocaleString("es-CL")],
      ["Tareas totales", tasksTotal || 0],
      ["Completadas", byStatus.completed || 0],
      ["En progreso", byStatus.in_progress || 0],
      ["Canceladas", byStatus.cancelled || 0],
      ["Pendientes", byStatus.pending || 0],
    ],
    theme: "grid",
    styles: {
      fillColor: PAGE_BG,
      textColor: TEXT,
      lineColor: ACCENT,
      lineWidth: 0.2,
      fontSize: 11,
    },
    headStyles: {
      fillColor: ACCENT,
      textColor: PAGE_BG,
      fontStyle: "bold",
    },
    alternateRowStyles: { fillColor: [30, 41, 59] },
  });

  bodyText(
    pdf,
    "Estos indicadores resumen el estado operacional y comercial. El monto total corresponde a la suma registrada en oportunidades vigentes.",
    pdf.lastAutoTable.finalY + 10,
    pageWidth - 40
  );

  // =========== 🥧 Oportunidades ===========
  pdf.addPage();
  darkPage(pdf);
  sectionTitle(pdf, "Distribución de oportunidades por etapa", 25);

  const stageArray = Object.entries(byStage || {});
  if (stageArray.length) {
    const sLabels = stageArray.map(([k]) => k);
    const sValues = stageArray.map(([, v]) => v);
    const pieImg = await chartJSNodeCanvas.renderToDataURL({
      type: "pie",
      data: {
        labels: sLabels,
        datasets: [{
          data: sValues,
          backgroundColor: ["#22c55e","#3b82f6","#f59e0b","#ef4444","#a855f7","#0ea5e9"],
          borderColor: "#0f172a",
          borderWidth: 2,
        }],
      },
    });
    pdf.addImage(pieImg, "PNG", 25, 45, 160, 90);
    bodyText(
      pdf,
      "Este gráfico muestra la proporción por etapa (ganadas, perdidas, prospectos, etc.). Un mayor peso en etapas avanzadas (p. ej., WON) sugiere un embudo saludable y efectividad comercial.",
      145,
      pageWidth - 40
    );
  } else {
    bodyText(pdf, "No hay datos de oportunidades disponibles.", 45, pageWidth - 40);
  }

  // =========== 📊 Estado de tareas ===========
  pdf.addPage();
  darkPage(pdf);
  sectionTitle(pdf, "Estado general de tareas", 25);

  const statusKeys2 = Object.keys(byStatus || {});
  const statusVals2 = Object.values(byStatus || {});
  if (statusVals2.length) {
    const barImg = await chartJSNodeCanvas.renderToDataURL({
      type: "bar",
      data: {
        labels: statusKeys2,
        datasets: [
          { label: "Tareas", data: statusVals2, backgroundColor: ["#22c55e","#3b82f6","#f59e0b","#ef4444"] },
        ],
      },
      options: {
        scales: {
          x: { ticks: { color: "#f1f5f9" }, grid: { color: GRID } },
          y: { ticks: { color: "#f1f5f9" }, grid: { color: GRID } },
        },
      },
    });
    pdf.addImage(barImg, "PNG", 25, 45, 160, 90);
    bodyText(
      pdf,
      "Un alto porcentaje de tareas completadas denota eficiencia operacional. Si aumentan las canceladas o pendientes, es recomendable revisar asignaciones y prioridades.",
      145,
      pageWidth - 40
    );
  } else {
    bodyText(pdf, "No hay datos de tareas disponibles.", 45, pageWidth - 40);
  }

  // =========== 📈 Tendencia mensual ===========
  if (Array.isArray(monthly) && monthly.length) {
    const hasDeals = monthly.some(m => m?.deals != null);
    const hasTasks = monthly.some(m => m?.tasks != null);
    const hasAmount = monthly.some(m => m?.totalAmount != null);

    if (hasDeals || hasTasks || hasAmount) {
      pdf.addPage();
      darkPage(pdf);
      sectionTitle(pdf, "Evolución mensual", 25);

      const labelsM = monthly.map(m => m.month);
      const datasets = [];
      if (hasDeals) datasets.push({ label: "Oportunidades", data: monthly.map(m => m.deals || 0), borderColor: "#22c55e", tension: 0.35 });
      if (hasTasks) datasets.push({ label: "Tareas", data: monthly.map(m => m.tasks || 0), borderColor: "#3b82f6", tension: 0.35 });
      if (hasAmount) datasets.push({ label: "Monto", data: monthly.map(m => m.totalAmount || 0), borderColor: "#f59e0b", tension: 0.35 });

      const lineImg = await chartJSNodeCanvas.renderToDataURL({
        type: "line",
        data: { labels: labelsM, datasets },
        options: {
          plugins: { legend: { labels: { color: "#f1f5f9" } } },
          scales: {
            x: { ticks: { color: "#f1f5f9" }, grid: { color: GRID } },
            y: { ticks: { color: "#f1f5f9" }, grid: { color: GRID } },
          },
        },
      });

      pdf.addImage(lineImg, "PNG", 25, 45, 160, 90);
      bodyText(
        pdf,
        "La tendencia mensual permite visualizar estacionalidad, aceleración o desaceleración de actividad (oportunidades, tareas y/o montos). Útil para planificar capacidad y metas.",
        145,
        pageWidth - 40
      );
    }
  }

  // =========== 🧾 Conclusiones ===========
  pdf.addPage();
  darkPage(pdf);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(18);
  pdf.setTextColor(...TEXT);
  pdf.text("Conclusiones generales", 20, 25);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(12);
  pdf.setTextColor(...TEXT_MID);
  pdf.text(
    `Este informe consolida el rendimiento operativo y comercial. 
El análisis por etapas y estado de tareas facilita la toma de decisiones. 
Se recomienda revisar periódicamente la tendencia mensual para anticipar necesidades y oportunidades.`,
    20, 45, { maxWidth: pageWidth - 40, align: "justify" }
  );

  // =========== Pie de página ===========
  const pageCount = pdf.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    pdf.setPage(i);
    pdf.setFontSize(9);
    pdf.setTextColor(160, 160, 160);
    pdf.text("DTCORES © 2025 — Informe de Rendimiento", 10, pageHeight - 10);
    pdf.text(`Página ${i} de ${pageCount}`, pageWidth - 45, pageHeight - 10);
  }

  // =========== Guardar ===========
  const folder = path.join(process.cwd(), "reports");
  fs.mkdirSync(folder, { recursive: true });
  const reportPath = path.join(folder, `Informe_DTCORES_${fecha}.pdf`);
  pdf.save(reportPath);
  return reportPath;
}
