// backend/src/utils/jwt.js
import jwt from "jsonwebtoken";
import "dotenv/config";

const SECRET = process.env.JWT_SECRET;

// 🔹 Genera un token JWT con expiración (7 días por defecto)
export function signToken(payload, opts = {}) {
  return jwt.sign(payload, SECRET, { expiresIn: "7d", ...opts });
}

// 🔹 Verifica y decodifica un token JWT
export function verifyToken(token) {
  return jwt.verify(token, SECRET);
}
