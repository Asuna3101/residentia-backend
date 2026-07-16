// tools/seedChatbotDemo.js
// Script para poblar datos de demostración que el Chatbot RAG puede consultar:
// deudas (morosidad), reservas de áreas comunes y documentos (reglamento/acta/comunicado).
//
// Uso:  node tools/seedChatbotDemo.js [buildingId]
// Si no se indica buildingId, se usa "demo" (mismo valor que usa el frontend
// como edificio de respaldo cuando no hay uno seleccionado en Mis Edificios).
require("dotenv").config();
const sequelize = require("../config/database");
const Deuda = require("../models/Deuda");
const Reserva = require("../models/Reserva");
const ChatDocument = require("../models/ChatDocument");

const REGLAMENTO = `Reglamento Interno de Convivencia

Artículo 5 — Mascotas: Se permite la tenencia de mascotas en las unidades, siempre que
no representen un peligro ni una molestia constante para los vecinos. Los propietarios
son responsables de recoger los desechos de sus mascotas en las áreas comunes.

Artículo 8 — Ruidos molestos: Está prohibido generar ruidos que excedan los niveles de
convivencia normal entre las 22:00 y las 08:00 horas. Se exceptúan eventos autorizados
previamente por la administración en el salón de eventos.

Artículo 12 — Áreas comunes: El uso del quincho, salón de eventos, gimnasio y piscina
requiere reserva previa a través del sistema. Las reservas no utilizadas dentro de los
15 minutos posteriores a la hora de inicio podrán ser liberadas para otros residentes.`;

const ACTA = `Acta de Asamblea Ordinaria — Marzo 2026

Se reunió el comité de administración con quórum suficiente. Se trataron los siguientes
puntos y acuerdos:

1. Se aprueba por mayoría el aumento de la cuota de mantenimiento en un 5% a partir de
mayo de 2026, destinado al fondo de reserva.

2. Se acuerda iniciar el proceso de cotización para la impermeabilización de la terraza
común, con un plazo máximo de 60 días para presentar propuestas.

3. Se ratifica el reglamento de uso de áreas comunes vigente, sin modificaciones.`;

const COMUNICADO = `Comunicado — Mantenimiento de ascensores

Se informa a todos los residentes que los días martes y jueves de la próxima semana se
realizará mantenimiento preventivo del ascensor del edificio A, en el horario de 09:00 a
13:00 horas. Durante ese periodo, se recomienda utilizar las escaleras o el ascensor del
edificio B. Agradecemos su comprensión.`;

async function run() {
  const buildingId = process.argv[2] || "demo";

  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });

    // Limpia datos de demo previos para este edificio (script idempotente)
    await Deuda.destroy({ where: { buildingId } });
    await Reserva.destroy({ where: { buildingId } });
    await ChatDocument.destroy({ where: { buildingId } });

    await Deuda.bulkCreate([
      { buildingId, residente: "Carla Muñoz", residenteEmail: "carla.munoz@example.com", unidad: "302", monto: 85000, periodo: "2026-05", diasAtraso: 68, estado: "pendiente" },
      { buildingId, residente: "Jorge Ibáñez", residenteEmail: "jorge.ibanez@example.com", unidad: "105", monto: 45000, periodo: "2026-06", diasAtraso: 30, estado: "pendiente" },
      { buildingId, residente: "Marcela Rojas", residenteEmail: "marcela.rojas@example.com", unidad: "410", monto: 130000, periodo: "2026-04", diasAtraso: 95, estado: "pendiente" },
      { buildingId, residente: "Felipe Soto", residenteEmail: "felipe.soto@example.com", unidad: "201", monto: 45000, periodo: "2026-06", diasAtraso: 5, estado: "pendiente" },
      { buildingId, residente: "Andrea Vidal", residenteEmail: "andrea.vidal@example.com", unidad: "509", monto: 45000, periodo: "2026-06", diasAtraso: 0, estado: "pagado" },
    ]);

    await Reserva.bulkCreate([
      { buildingId, area: "Quincho", residente: "Jorge Ibáñez", fecha: "2026-07-19", horaInicio: "13:00", horaFin: "17:00", estado: "confirmada" },
      { buildingId, area: "Salón de eventos", residente: "Andrea Vidal", fecha: "2026-07-25", horaInicio: "18:00", horaFin: "23:00", estado: "confirmada" },
      { buildingId, area: "Gimnasio", residente: "Felipe Soto", fecha: "2026-07-16", horaInicio: "07:00", horaFin: "08:00", estado: "confirmada" },
      { buildingId, area: "Quincho", residente: "Marcela Rojas", fecha: "2026-07-12", horaInicio: "12:00", horaFin: "16:00", estado: "cancelada" },
    ]);

    await ChatDocument.bulkCreate([
      { buildingId, title: "Reglamento Interno de Convivencia", category: "reglamento", content: REGLAMENTO },
      { buildingId, title: "Acta de Asamblea Ordinaria — Marzo 2026", category: "acta", content: ACTA },
      { buildingId, title: "Comunicado — Mantenimiento de ascensores", category: "comunicado", content: COMUNICADO },
    ]);

    console.log(`✓ Datos de demostración del chatbot creados para buildingId="${buildingId}"`);
    console.log("  - 5 deudas, 4 reservas, 3 documentos (reglamento, acta, comunicado)");
    process.exit(0);
  } catch (err) {
    console.error("✗ Error creando datos de demostración:", err);
    process.exit(1);
  }
}

run();
