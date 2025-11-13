import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

// === Helpers ===
const randomFrom = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randomAmount = (min = 10000, max = 150000) => Math.floor(min + Math.random() * (max - min));
const monthsAgo = (n) => {
  const d = new Date();
  d.setMonth(d.getMonth() - n);
  return d;
};
const priorities = ["baja", "media", "alta"];
const taskStatuses = ["pending", "in_progress", "done", "canceled"];
const dealStages = ["PROSPECT", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "WON", "LOST"];

async function main() {
  console.log("🧹 Limpiando base de datos...");
  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE "Task", "Deal", "Contact", "User" RESTART IDENTITY CASCADE;
  `);

  // 👤 Usuarios
  console.log("👤 Creando usuarios...");
  const adminPass = await bcrypt.hash("Admin123!", 10);
  const lauraPass = await bcrypt.hash("Laura123!", 10);
  const carlosPass = await bcrypt.hash("Carlos123!", 10);
  const fernandaPass = await bcrypt.hash("Fernanda123!", 10);

  const [admin, laura, carlos, fernanda] = await Promise.all([
    prisma.user.create({ data: { name: "Admin DTCORES", email: "admin@dtcores.io", passwordHash: adminPass, role: "ADMIN" } }),
    prisma.user.create({ data: { name: "Laura Vendedora", email: "laura@techworld.cl", passwordHash: lauraPass, role: "EXEC" } }),
    prisma.user.create({ data: { name: "Carlos Ejecutivo", email: "carlos@ventaslatam.cl", passwordHash: carlosPass, role: "EXEC" } }),
    prisma.user.create({ data: { name: "Fernanda Soporte", email: "fernanda@clientes.cl", passwordHash: fernandaPass, role: "EXEC" } }),
  ]);

  // 📇 Contactos
  console.log("📇 Creando contactos (clientes y leads)...");
  const companies = [
    "VetCare", "PetCare Chile", "Animalia Ltda", "CanCat SPA", "ZooMarket",
    "PetNova", "HappyTails", "DogCity", "MiMascota.cl", "Vetanova",
    "ClinPet", "PetMed", "LovePet", "VetGlobal", "MascotTech",
    "AniCorp", "Petlife", "VitaPet", "AnimalPlanet", "PawsClub",
    "PetZone", "MascotApp", "PawPrint", "VetPlus", "PetFusion",
    "PetWorld", "CarePet", "VetClinic", "PetLink", "BestPet"
  ];

  const execs = [laura, carlos, fernanda];
  const contacts = [];

  for (let i = 0; i < companies.length; i++) {
    const owner = execs[i % execs.length];
    const contact = await prisma.contact.create({
      data: {
        name: `Contacto ${i + 1}`,
        company: companies[i],
        email: `${companies[i].toLowerCase().replace(/\s/g, "")}@mail.cl`,
        phone: `+56 9 ${Math.floor(10000000 + Math.random() * 89999999)}`,
        title: randomFrom(["Gerente", "Encargado Comercial", "Representante", "Asistente"]),
        ownerId: owner.id,
        tags: randomFrom([["cliente"], ["lead"], ["potencial"], ["premium"], ["inactivo"]]),
      },
    });
    contacts.push(contact);
  }

  // 💰 Deals
  console.log("💰 Creando oportunidades (deals)...");
  const deals = [];
  for (let i = 0; i < 50; i++) {
    const owner = randomFrom(execs);
    const contact = randomFrom(contacts);
    const stage = randomFrom(dealStages);
    const amount = randomAmount();
    const createdAt = monthsAgo(Math.floor(Math.random() * 12));

    const deal = await prisma.deal.create({
      data: {
        title: `${stage === "WON" ? "Venta" : "Propuesta"} ${contact.company}`,
        amount,
        stage,
        ownerId: owner.id,
        contactId: contact.id,
        createdAt,
        probability: Math.floor(Math.random() * 100),
      },
    });
    deals.push(deal);
  }

  // ✅ Tareas
  console.log("🗂️ Creando tareas (todas las combinaciones de estado y prioridad)...");
  const taskTitles = [
    "Enviar cotización", "Llamar al cliente", "Revisar contrato", "Coordinar reunión",
    "Actualizar CRM", "Responder correo", "Hacer seguimiento", "Preparar propuesta",
    "Confirmar pago", "Solicitar feedback", "Subir documentos", "Agendar visita",
    "Verificar inventario", "Planificar presentación", "Analizar resultados"
  ];

  for (let i = 0; i < 80; i++) {
    const owner = randomFrom(execs);
    const status = randomFrom(taskStatuses);
    const priority = randomFrom(priorities);
    const contact = randomFrom(contacts);
    const deal = randomFrom(deals);
    const createdAt = monthsAgo(Math.floor(Math.random() * 8));
    const dueDate = new Date(createdAt.getTime() + Math.random() * 1000 * 60 * 60 * 24 * 10);

    await prisma.task.create({
      data: {
        title: randomFrom(taskTitles),
        description: `Tarea relacionada con ${contact.company}.`,
        status,
        priority,
        ownerId: owner.id,
        contactId: contact.id,
        dealId: deal.id,
        createdAt,
        dueDate,
      },
    });
  }

  // 📈 Datos mensuales simulados
  console.log("📆 Generando distribución mensual coherente...");

  // 🔹 Eliminar tabla anterior (si existe)
  try {
    await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS "MonthlyStats";`);
  } catch (e) {
    console.warn("⚠️ No se pudo eliminar tabla previa:", e.message);
  }

  // 🔹 Crear tabla de estadísticas mensuales
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "MonthlyStats" (
      id SERIAL PRIMARY KEY,
      month TEXT,
      totalAmount INT,
      deals INT,
      tasks INT
    );
  `);

  // 🔹 Generar y poblar datos de 12 meses
  const months = Array.from({ length: 12 }, (_, i) => ({
    month: new Date(new Date().setMonth(new Date().getMonth() - i))
      .toLocaleString("es-CL", { month: "short", year: "numeric" }),
    totalAmount: randomAmount(200000, 600000),
    deals: Math.floor(Math.random() * 10 + 5),
    tasks: Math.floor(Math.random() * 25 + 10),
  })).reverse();

  for (const m of months) {
    await prisma.$executeRaw`
      INSERT INTO "MonthlyStats"(month, totalAmount, deals, tasks)
      VALUES (${m.month}, ${m.totalAmount}, ${m.deals}, ${m.tasks});
    `;
  }

  console.log("✅ Seed empresarial completado con éxito 🎉");
}

// === Ejecutar ===
main()
  .catch((e) => {
    console.error("❌ Error en seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
