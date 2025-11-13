// backend/src/modules/contacts/contacts.controller.js
import {
  listContacts,
  getContact,
  createContact,
  updateContact,
  deleteContact,
} from "./contacts.service.js";

/**
 * 📋 Listar contactos
 */
export async function listController(req, res) {
  try {
    const { q, page = 1, pageSize = 10 } = req.query;

    const data = await listContacts({
      userId: req.user.sub,
      role: req.user.role,
      q,
      page: Number(page),
      pageSize: Number(pageSize),
    });

    // ✅ Devuelve todo el objeto con paginación
    res.json(data);
  } catch (e) {
    res
      .status(400)
      .json({ message: e.message || "Error al listar contactos" });
  }
}

/**
 * 📄 Obtener un contacto por ID
 */
export async function getController(req, res) {
  try {
    const data = await getContact({
      id: req.params.id,
      userId: req.user.sub,
      role: req.user.role,
    });
    res.json(data);
  } catch (e) {
    res.status(404).json({ message: e.message || "No encontrado" });
  }
}

/**
 * ➕ Crear contacto
 */
export async function createController(req, res) {
  try {
    const data = await createContact({
      userId: req.user.sub,
      data: req.body || {},
    });
    res.status(201).json(data);
  } catch (e) {
    const msg =
      e.code === "P2002"
        ? "El email ya está utilizado por otro contacto"
        : e.message || "Error al crear";
    res.status(400).json({ message: msg });
  }
}

/**
 * ✏️ Actualizar contacto
 */
export async function updateController(req, res) {
  try {
    const data = await updateContact({
      id: req.params.id,
      userId: req.user.sub,
      role: req.user.role,
      data: req.body || {},
    });
    res.json(data);
  } catch (e) {
    const msg =
      e.code === "P2002"
        ? "El email ya está utilizado por otro contacto"
        : e.message || "Error al actualizar";
    res.status(400).json({ message: msg });
  }
}

/**
 * 🗑️ Eliminar contacto
 */
export async function deleteController(req, res) {
  try {
    const data = await deleteContact({
      id: req.params.id,
      userId: req.user.sub,
      role: req.user.role,
    });
    res.json(data);
  } catch (e) {
    res
      .status(400)
      .json({ message: e.message || "Error al eliminar" });
  }
}
