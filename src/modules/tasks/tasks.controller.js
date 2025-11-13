import {
    listTasks,
    createTask,
    updateTask,
    deleteTask,
  } from "./tasks.service.js";
  
  /** 🔹 GET /tasks */
  export async function listController(req, res) {
    try {
      const { q, status, page = 1, pageSize = 10 } = req.query;
      const data = await listTasks({
        userId: req.user.sub,
        role: req.user.role,
        q,
        status,
        page,
        pageSize,
      });
      res.json(data);
    } catch (err) {
      res.status(400).json({ message: err.message || "Error al listar tareas" });
    }
  }
  
  /** 🔹 POST /tasks */
  export async function createController(req, res) {
    try {
      const task = await createTask({
        userId: req.user.sub,
        data: req.body,
      });
      res.status(201).json(task);
    } catch (err) {
      res.status(400).json({ message: err.message || "Error al crear tarea" });
    }
  }
  
  /** 🔹 PUT /tasks/:id */
/** 🔹 PUT /tasks/:id */
export async function updateController(req, res) {
  try {
    console.log("🧠 [PUT /tasks] Body recibido:", req.body);
    console.log("👤 Usuario:", req.user);

    const task = await updateTask({
      id: req.params.id,
      userId: req.user.sub,
      role: req.user.role, // ✅ importante: pasar el rol
      data: req.body,
    });

    res.json(task);
  } catch (err) {
    console.error("❌ Error en updateController:", err);
    res.status(400).json({ message: err.message || "Error al actualizar tarea" });
  }
}

  
  /** 🔹 DELETE /tasks/:id */
  export async function deleteController(req, res) {
    try {
      const task = await deleteTask({
        id: req.params.id,
        userId: req.user.sub,
      });
      res.json(task);
    } catch (err) {
      res.status(400).json({ message: err.message || "Error al eliminar tarea" });
    }
  }
  