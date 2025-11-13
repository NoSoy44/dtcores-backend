// backend/src/middlewares/auth.middleware.js
import { verifyToken } from "../utils/jwt.js";

// Middleware para proteger rutas con JWT
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const [, token] = header.split(" "); // Extrae el token del header "Bearer <token>"

  if (!token) {
    return res.status(401).json({ message: "Token requerido" });
  }

  try {
    const payload = verifyToken(token);

    // Guardar info del usuario para uso en controladores
    req.user = payload;

    // 🔐 Validación de roles (solo si el token incluye un campo "role")
    const role = payload.role || payload.userRole || null;
    const rolesPermitidos = ["EXEC", "ADMIN"];

    if (role && !rolesPermitidos.includes(role)) {
      return res.status(403).json({ message: "Acceso denegado: rol no autorizado" });
    }

    next();
  } catch (err) {
    console.error("❌ Error de autenticación:", err.message);
    res.status(401).json({ message: "Token inválido o expirado" });
  }
}
