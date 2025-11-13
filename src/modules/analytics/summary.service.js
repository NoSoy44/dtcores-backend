import { prisma } from "../../db/index.js";

export async function getSummary({ userId, role }) {
  console.log("📊 Generando resumen para:", { userId, role });

  // 🔹 Filtro dinámico según el rol
  const where = role === "ADMIN" ? {} : { ownerId: Number(userId) };

  // 🚀 Consultas paralelas para eficiencia
  const [contactsCount, deals, tasksByStatus] = await Promise.all([
    prisma.contact.count({ where }),
    prisma.deal.findMany({
      where,
      select: { stage: true, amount: true },
    }),
    prisma.task.groupBy({
      by: ["status"],
      _count: { status: true },
      where,
    }),
  ]);

  // 💰 Calcular totales
  const totalAmount = deals.reduce((sum, d) => sum + Number(d.amount || 0), 0);
  const activeDeals = deals.filter((d) => !["WON", "LOST"].includes(d.stage)).length;

  // 🧮 Agrupar por etapas de deals
  const stages = await prisma.deal.groupBy({
    by: ["stage"],
    _count: { stage: true },
    where,
  });

  const dealsByStage = Object.fromEntries(stages.map((s) => [s.stage, s._count.stage]));
  const tasksByState = Object.fromEntries(tasksByStatus.map((t) => [t.status, t._count.status]));

  // 🧠 Normalizar estados de tareas (para coincidir con el frontend)
  const normalizedTasks = {
    pending: tasksByState.pending || 0,
    in_progress: tasksByState.in_progress || 0,
    completed: (tasksByState.completed || 0) + (tasksByState.done || 0),
    cancelled: (tasksByState.cancelled || 0) + (tasksByState.canceled || 0),
  };

  // 🧾 Estructura final para el dashboard
  const summary = {
    contacts: contactsCount,
    deals: {
      total: deals.length,
      active: activeDeals,
      totalAmount,
      byStage: dealsByStage,
    },
    tasks: {
      total: tasksByStatus.reduce((sum, t) => sum + t._count.status, 0),
      byStatus: normalizedTasks,
    },
  };

  console.log("✅ Resumen generado:", summary);
  return summary;
}

// 📊 Evolución mensual de deals y tareas
export async function getMonthlySummary({ userId, role }) {
  const where = role === "ADMIN" ? {} : { ownerId: userId };

  // 🔹 Agrupar deals por mes
  const dealsByMonth = await prisma.deal.groupBy({
    by: ["createdAt"],
    _sum: { amount: true },
    _count: { _all: true },
    where,
  });

  // 🔹 Agrupar tareas por mes
  const tasksByMonth = await prisma.task.groupBy({
    by: ["createdAt"],
    _count: { _all: true },
    where,
  });

  // 📅 Formatear resultados agrupando por mes/año
  const formatMonth = (date) => {
    const d = new Date(date);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  };

  const dealsGrouped = {};
  for (const d of dealsByMonth) {
    const key = formatMonth(d.createdAt);
    if (!dealsGrouped[key]) dealsGrouped[key] = { amount: 0, count: 0 };
    dealsGrouped[key].amount += Number(d._sum.amount || 0);
    dealsGrouped[key].count += d._count._all;
  }

  const tasksGrouped = {};
  for (const t of tasksByMonth) {
    const key = formatMonth(t.createdAt);
    if (!tasksGrouped[key]) tasksGrouped[key] = 0;
    tasksGrouped[key] += t._count._all;
  }

  // 📊 Combinar datos para frontend
  const allMonths = Array.from(
    new Set([...Object.keys(dealsGrouped), ...Object.keys(tasksGrouped)])
  ).sort();

  const result = allMonths.map((m) => ({
    month: m,
    deals: dealsGrouped[m]?.count || 0,
    tasks: tasksGrouped[m] || 0,
    totalAmount: dealsGrouped[m]?.amount || 0,
  }));

  return result;
}
