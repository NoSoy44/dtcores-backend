import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { prisma } from "../../db/index.js";

export async function loginUser(email, password) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error("Usuario no encontrado");

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw new Error("Contraseña incorrecta");

  // 🧩 Generar token con ID (sub) y rol
  const token = jwt.sign(
    {
      sub: user.id,
      role: user.role,
      email: user.email,
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}
