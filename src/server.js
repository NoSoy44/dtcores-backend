import "dotenv/config";
import express from "express";
import cors from "cors";

import authRoutes from "./modules/auth/auth.routes.js";
import contactsRoutes from "./modules/contacts/contacts.routes.js";
import dealsRoutes from "./modules/deals/deals.routes.js";
import { router as taskRoutes } from "./modules/tasks/tasks.routes.js";
import analyticsRoutes from "./modules/analytics/summary.routes.js";
import reportsRoutes from "./modules/reports/reports.routes.js";

const app = express();

// ⭐ Lista de orígenes permitidos
const allowedOrigins = [
  "http://localhost:5173",           // Desarrollo
  "https://dtcores.efrenmunoz.cl",   // Producción
];

// ⭐ Middleware CORS seguro
app.use(
  cors({
    origin: (origin, callback) => {
      // Permite herramientas sin origin (Postman, Curl)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS bloqueado: ${origin}`));
    },
    credentials: true,
  })
);

app.use(express.json());

// 🧩 Rutas principales
app.use("/auth", authRoutes);
app.use("/contacts", contactsRoutes);
app.use("/deals", dealsRoutes);
app.use("/tasks", taskRoutes);
app.use("/analytics", analyticsRoutes);
app.use("/reports", reportsRoutes);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 API escuchando en http://localhost:${PORT}`);
});
