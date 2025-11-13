// backend/src/modules/contacts/contacts.service.js
import { prisma } from "../../db/index.js";

/**
 * 📋 Lista contactos (filtra según rol)
 */
export async function listContacts({ userId, q, page = 1, pageSize = 10, role }) {
  const skip = (page - 1) * pageSize;

  // 🔹 Condición base
  const where = {};

  // Si el usuario no es ADMIN, solo ve sus contactos
  if (role !== "ADMIN") {
    where.ownerId = userId; // ✅ corregido
  }

  // 🔍 Filtro de búsqueda
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { company: { contains: q, mode: "insensitive" } },
    ];
  }

  // 🚀 Consultas paralelas (más eficiente)
  const [items, total] = await Promise.all([
    prisma.contact.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      include: { owner: { select: { name: true, email: true } } }, // útil para admin
    }),
    prisma.contact.count({ where }),
  ]);

  return { items, total, page, pageSize };
}

/**
 * 📄 Obtiene un contacto por ID (valida permisos)
 */
export async function getContact({ id, userId, role }) {
  const where = { id: Number(id) };
  if (role !== "ADMIN") where.ownerId = userId; // ✅ corregido

  const contact = await prisma.contact.findFirst({ where });
  if (!contact) throw new Error("Contacto no encontrado");
  return contact;
}

/**
 * ➕ Crea contacto
 */
export async function createContact({ userId, data }) {
  return prisma.contact.create({
    data: {
      name: data.name,
      email: data.email,
      phone: data.phone,
      company: data.company,
      title: data.title,
      notes: data.notes,
      tags: data.tags || [],
      owner: { connect: { id: userId } }, // ✅ correcto
    },
  });
}

/**
 * ✏️ Actualiza contacto (valida permisos)
 */
export async function updateContact({ id, userId, role, data }) {
  const where = { id: Number(id) };
  if (role !== "ADMIN") where.ownerId = userId; // ✅ corregido

  const existing = await prisma.contact.findFirst({ where });
  if (!existing) throw new Error("No tienes permisos o el contacto no existe");

  return prisma.contact.update({
    where: { id: Number(id) },
    data,
  });
}

/**
 * 🗑️ Elimina contacto (valida permisos)
 */
export async function deleteContact({ id, userId, role }) {
  const where = { id: Number(id) };
  if (role !== "ADMIN") where.ownerId = userId; // ✅ corregido

  const existing = await prisma.contact.findFirst({ where });
  if (!existing) throw new Error("No tienes permisos o el contacto no existe");

  return prisma.contact.delete({ where: { id: Number(id) } });
}
