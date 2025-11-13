// backend/src/modules/tasks/tasks.service.js
import { prisma } from "../../db/index.js";

/** 🔧 Utilidades para normalizar estados **/
const normalizeToDB = (status) => {
  if (!status) return undefined;
  switch (status.toLowerCase()) {
    case "completed":
    case "done":
      return "done";
    case "cancelled":
    case "canceled":
      return "canceled";
    case "in_progress":
      return "in_progress";
    case "pending":
      return "pending";
    default:
      return status;
  }
};

const normalizeFromDB = (status) => {
  if (!status) return status;
  switch (status) {
    case "done":
      return "completed";
    case "canceled":
      return "cancelled";
    default:
      return status;
  }
};

/**
 * 📋 Listar tareas con paginación y filtros
 */
export async function listTasks({ userId, role, q = "", status = "", page = 1, pageSize = 10 }) {
  const where = {};

  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ];
  }

  if (status) where.status = normalizeToDB(status);

  if (role !== "ADMIN") where.ownerId = userId;

  const [items, total] = await Promise.all([
    prisma.task.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: Number(pageSize),
      include: {
        contact: { select: { id: true, name: true } },
        deal: { select: { id: true, title: true } },
      },
    }),
    prisma.task.count({ where }),
  ]);

  // 🧠 Convertir los estados a formato frontend
  const mapped = items.map((t) => ({
    ...t,
    status: normalizeFromDB(t.status),
  }));

  return { items: mapped, total, page, pageSize };
}

/**
 * ➕ Crear tarea
 */
export async function createTask({ userId, data }) {
  const safeData = {
    title: data.title,
    description: data.description || "",
    dueDate: data.dueDate ? new Date(data.dueDate) : null,
    priority: data.priority || null,
    status: normalizeToDB(data.status) || "pending",
    owner: { connect: { id: userId } },
    contactId: data.contactId ? Number(data.contactId) : null,
    dealId: data.dealId ? Number(data.dealId) : null,
  };

  const created = await prisma.task.create({ data: safeData });
  return { ...created, status: normalizeFromDB(created.status) };
}

/**
 * ✏️ Actualizar tarea
 */
export async function updateTask({ id, userId, role, data }) {
  const existing = await prisma.task.findUnique({ where: { id: Number(id) } });
  if (!existing) throw new Error("Tarea no encontrada");

  if (role !== "ADMIN" && existing.ownerId !== userId) {
    throw new Error("No autorizado");
  }

  const normalizeInt = (val) =>
    val === "" || val === undefined || val === null ? null : Number(val);

  const safeData = {
    title: data.title,
    description: data.description || "",
    dueDate: data.dueDate ? new Date(data.dueDate) : existing.dueDate,
    priority: data.priority || existing.priority,
    status: normalizeToDB(data.status) || existing.status,
    contactId: normalizeInt(data.contactId),
    dealId: normalizeInt(data.dealId),
  };

  const updated = await prisma.task.update({
    where: { id: Number(id) },
    data: safeData,
  });

  return { ...updated, status: normalizeFromDB(updated.status) };
}

/**
 * 🗑️ Eliminar tarea
 */
export async function deleteTask({ id, userId, role }) {
  const existing = await prisma.task.findUnique({ where: { id: Number(id) } });
  if (!existing) throw new Error("Tarea no encontrada");

  if (role !== "ADMIN" && existing.ownerId !== userId) {
    throw new Error("No autorizado");
  }

  const deleted = await prisma.task.delete({ where: { id: Number(id) } });
  return { ...deleted, status: normalizeFromDB(deleted.status) };
}
