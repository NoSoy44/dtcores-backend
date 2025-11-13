import { loginUser } from "./auth.service.js";

export async function loginController(req, res) {
  try {
    const { email, password } = req.body;
    const result = await loginUser(email, password); // 👈 aquí
    res.json(result);
  } catch (err) {
    console.error("❌ Error en login:", err);
    res.status(400).json({ message: err.message || "Error en login" });
  }
}

