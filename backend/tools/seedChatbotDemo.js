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
const pool = require("../db/pool");
const UnitRepository = require("../repositories/UnitRepository");
const RecibosRepository = require("../repositories/financial/RecibosRepository");
const FondoRepository = require("../repositories/financial/FondoRepository");

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

// Recibos y fondo de reserva requieren un edificio y unidades reales (FKs UUID),
// a diferencia de Deuda/Reserva que aceptan cualquier buildingId como string.
async function seedFinancial(buildingId) {
  const NUMEROS = ["302", "105", "410", "201"];
  const unitRepository = new UnitRepository();
  await unitRepository.bulkInsert(buildingId, NUMEROS.map((numero) => ({ numero })));
  const units = await unitRepository.findByBuilding(buildingId);
  const unitByNumero = Object.fromEntries(units.map((u) => [u.numero, u.id]));

  // ADVERTENCIA: esto borra TODOS los recibos/fondo_movimientos del buildingId dado,
  // no solo datos de demo — no correr este script contra un edificio con datos reales.
  await pool.query("DELETE FROM recibos WHERE building_id = $1", [buildingId]);
  await pool.query("DELETE FROM fondo_movimientos WHERE building_id = $1", [buildingId]);

  const recibosRepository = new RecibosRepository();
  const RECIBOS_DEMO = [
    { numero: "302", periodo: "2026-06", monto: 450, fechaVencimiento: "2026-06-10", abonado: 0 },
    { numero: "105", periodo: "2026-07", monto: 450, fechaVencimiento: "2026-07-10", abonado: 450 },
    { numero: "410", periodo: "2026-07", monto: 450, fechaVencimiento: "2026-07-10", abonado: 200 },
    { numero: "201", periodo: "2026-07", monto: 450, fechaVencimiento: "2026-08-05", abonado: 0 },
  ];
  for (const r of RECIBOS_DEMO) {
    const unitId = unitByNumero[r.numero];
    if (!unitId) continue;
    const created = await recibosRepository.create(buildingId, {
      unitId, periodo: r.periodo, monto: r.monto, fechaVencimiento: r.fechaVencimiento,
    });
    if (r.abonado > 0) await recibosRepository.registrarPago(buildingId, created.id, r.abonado);
  }

  const fondoRepository = new FondoRepository();
  await fondoRepository.registrarMovimiento(buildingId, { tipo: "aporte", monto: 5000, descripcion: "Cuota extraordinaria", fecha: "2026-07-01" });
  await fondoRepository.registrarMovimiento(buildingId, { tipo: "aporte", monto: 3000, descripcion: "Aporte mensual", fecha: "2026-07-10" });
  await fondoRepository.registrarMovimiento(buildingId, { tipo: "retiro", monto: 1500, descripcion: "Mantenimiento ascensor", fecha: "2026-07-12" });

  console.log(`  - ${RECIBOS_DEMO.length} recibos, 3 movimientos de fondo de reserva`);
}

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

    if (UUID_RE.test(buildingId)) {
      const { rows } = await pool.query("SELECT id FROM buildings WHERE id = $1", [buildingId]);
      if (rows.length > 0) {
        await seedFinancial(buildingId);
      } else {
        console.log(`⚠ No se sembraron recibos/fondo: no existe un edificio con id="${buildingId}".`);
      }
    } else {
      console.log(
        `⚠ No se sembraron recibos/fondo: "${buildingId}" no es un UUID real de edificio ` +
        `(recibos/fondo requieren un edificio y unidades reales). Crea un edificio desde la UI y ` +
        `vuelve a correr: node tools/seedChatbotDemo.js <uuid-del-edificio>`
      );
    }

    process.exit(0);
  } catch (err) {
    console.error("✗ Error creando datos de demostración:", err);
    process.exit(1);
  }
}

run();
