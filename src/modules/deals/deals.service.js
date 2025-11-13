import { prisma } from "../../db/index.js";

/** 🧩 Helper: validar que el contacto pertenezca al mismo usuario */
async function ensureContactOwnership({ userId, contactId }) {
  if (contactId == null) return null;

  const contact = await prisma.contact.findFirst({
    where: { id: Number(contactId), ownerId: userId },
    select: { id: true, name: true, email: true },
  });

  if (!contact) throw new Error("Contacto no encontrado o sin permisos");
  return contact;
}

/** 📋 Obtener tablero completo agrupado por etapa */
export async function getBoard({ userId }) {
  const deals = await prisma.deal.findMany({
    where: { ownerId: userId },
    orderBy: [{ stage: "asc" }, { order: "asc" }, { id: "asc" }],
    include: {
      contact: { select: { id: true, name: true, email: true, phone: true } },
    },
  });

  // Traducciones de las etapas (sin cambiar los valores técnicos)
  const stageLabels = {
    PROSPECT: "Prospecto",
    QUALIFIED: "Calificada",
    PROPOSAL: "Propuesta enviada",
    NEGOTIATION: "Negociación",
    WON: "Ganada",
    LOST: "Perdida",
  };

  // etapas base del tablero
  const stages = ["PROSPECT", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "WON", "LOST"];

  // agrupamos las oportunidades y añadimos el label en español
  const columns = stages.map((stage) => ({
    stage,
    stage_label: stageLabels[stage] || stage, // 👈 etiqueta traducida
    items: deals
      .filter((d) => d.stage === stage)
      .map((d) => ({
        ...d,
        stage_label: stageLabels[d.stage] || d.stage, // 👈 etiqueta traducida también dentro
      })),
  }));

  return { columns };
}


/** ➕ Crear nueva oportunidad */
export async function createDeal({ userId, data }) {
  if (!data.title || !data.title.trim())
    throw new Error("El título es requerido");

  const stage = data.stage || "PROSPECT";

  // validar contacto (si viene)
  const { contactId, ...rest } = data || {};
  if (contactId != null) await ensureContactOwnership({ userId, contactId });

  // determinar el próximo orden
  const max = await prisma.deal.aggregate({
    where: { ownerId: userId, stage },
    _max: { order: true },
  });
  const nextOrder = (max._max.order ?? -1) + 1;

  // crear oportunidad
  const created = await prisma.deal.create({
    data: {
      ...rest,
      title: data.title.trim(),
      stage,
      order: nextOrder,
      amount: data.amount ? Number(data.amount) : null,
      probability: data.probability ?? null,
      notes: data.notes ?? null,
      contactId: contactId != null ? Number(contactId) : null,
      ownerId: userId,
    },
    include: {
      contact: { select: { id: true, name: true, email: true, phone: true } },
    },
  });

  return created;
}

/** ✏️ Actualizar campos de una oportunidad */
export async function updateDeal({ userId, id, data }) {
  const dealId = Number(id);
  if (!dealId) throw new Error("ID inválido");

  const existing = await prisma.deal.findFirst({
    where: { id: dealId, ownerId: userId },
  });
  if (!existing) throw new Error("Oportunidad no encontrada o sin permisos");

  // manejar cambio de contacto
  let nextContactId = existing.contactId;
  if ("contactId" in data) {
    if (data.contactId == null) nextContactId = null;
    else {
      await ensureContactOwnership({ userId, contactId: data.contactId });
      nextContactId = Number(data.contactId);
    }
  }

  const updated = await prisma.deal.update({
    where: { id: dealId },
    data: {
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.amount !== undefined
        ? { amount: data.amount ? Number(data.amount) : null }
        : {}),
      ...(data.probability !== undefined
        ? { probability: data.probability } : {}),
      ...(data.notes !== undefined ? { notes: data.notes } : {}),
      ...(data.stage !== undefined ? { stage: data.stage } : {}),
      contactId: nextContactId,
    },
    include: {
      contact: { select: { id: true, name: true, email: true, phone: true } },
    },
  });

  return updated;
}

/** 🗑️ Eliminar oportunidad */
export async function deleteDeal({ userId, id }) {
  const dealId = Number(id);
  const existing = await prisma.deal.findFirst({
    where: { id: dealId, ownerId: userId },
  });

  if (!existing) {
    console.warn(`⚠️ Deal ${dealId} ya no existe o sin permisos (petición duplicada).`);
    return { message: "Ya fue eliminado o no existe", id: dealId };
  }

  await prisma.deal.delete({
    where: { id: dealId },
  });

  return { message: "Oportunidad eliminada correctamente", id: dealId };
}

/** 🔀 Mover oportunidad entre columnas o posiciones (drag & drop) */
export async function moveDeal({ userId, id, toStage, toIndex }) {
  const dealId = Number(id);
  if (!dealId) throw new Error("ID inválido");

  const deal = await prisma.deal.findFirst({
    where: { id: dealId, ownerId: userId },
  });
  if (!deal) throw new Error("Oportunidad no encontrada o sin permisos");

  // si no cambia de columna → solo reordenar
  if (deal.stage === toStage) {
    return prisma.$transaction(async (tx) => {
      const fromIndex = deal.order;
      if (toIndex === fromIndex) return deal;

      if (toIndex > fromIndex) {
        await tx.deal.updateMany({
          where: {
            ownerId: userId,
            stage: deal.stage,
            order: { gt: fromIndex, lte: toIndex },
          },
          data: { order: { decrement: 1 } },
        });
      } else {
        await tx.deal.updateMany({
          where: {
            ownerId: userId,
            stage: deal.stage,
            order: { gte: toIndex, lt: fromIndex },
          },
          data: { order: { increment: 1 } },
        });
      }

      return tx.deal.update({
        where: { id: deal.id },
        data: { order: toIndex },
      });
    });
  }

  // si cambia de columna → reordenar origen y destino
  return prisma.$transaction(async (tx) => {
    await tx.deal.updateMany({
      where: { ownerId: userId, stage: deal.stage, order: { gt: deal.order } },
      data: { order: { decrement: 1 } },
    });

    await tx.deal.updateMany({
      where: { ownerId: userId, stage: toStage, order: { gte: toIndex } },
      data: { order: { increment: 1 } },
    });

    return tx.deal.update({
      where: { id: deal.id },
      data: { stage: toStage, order: toIndex },
    });
  });
}
