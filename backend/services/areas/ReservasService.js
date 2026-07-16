// services/areas/ReservasService.js — Módulo 6: Reservas con lock distribuido Redis (HU-04..HU-06)
// NOTA: getAll/findByArea siguen intactos — son el contrato que lee el Chatbot
// RAG (Módulo 7, ADR-RAG-02) directo sobre el modelo Sequelize `Reserva`
// (estado === "confirmada" para reservas activas). El resto de este servicio
// (create/update/cancel) usa `pg` directo vía ReservaRepository para el
// control de concurrencia real (ADR-RV-03/ADR-RES-04, QA-01/QA-05/QA-06).
//
// El enum interno de `estado` solo tiene "confirmada"/"cancelada" (no se
// toca, lo lee el RAG). El frontend distingue tres estados — "activa",
// "completada", "cancelada" (HU-06) — así que "completada" se calcula al
// vuelo comparando fecha/horaFin contra la hora actual, nunca se persiste.
const crypto = require("crypto");

const LOCK_TTL_SECONDS = 5;

function formatFecha(value) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return value;
}

function computeEstado(row) {
  if (row.estado === "cancelada") return "cancelada";
  const fin = new Date(`${formatFecha(row.fecha)}T${row.horaFin}:00`);
  return fin.getTime() <= Date.now() ? "completada" : "activa";
}

function toDTO(row) {
  return {
    id: row.id,
    area: row.area_nombre || row.area,
    unidad: row.unidadId || null,
    fecha: formatFecha(row.fecha),
    horaInicio: row.horaInicio,
    horaFin: row.horaFin,
    estado: computeEstado(row),
  };
}

function lockKey(areaId, fecha, horaInicio, horaFin) {
  return `lock:area:${areaId}:${fecha}:${horaInicio}-${horaFin}`;
}

class ReservasService {
  constructor(reservaRepository, redisClient, commonAreaRepository, disponibilidadService) {
    this.reservaRepository = reservaRepository;
    this.redis = redisClient;
    this.commonAreaRepository = commonAreaRepository;
    this.disponibilidadService = disponibilidadService;
  }

  async getAll(buildingId) {
    return this.reservaRepository.findAllByBuilding(buildingId);
  }

  async findByArea(buildingId, area) {
    return this.reservaRepository.findByArea(buildingId, area);
  }

  async list(buildingId, { area, estado } = {}) {
    const rows = await this.reservaRepository.findFiltered(buildingId, { area });
    const dtos = rows.map(toDTO);
    return estado ? dtos.filter((r) => r.estado === estado) : dtos;
  }

  _validateHorario(fecha, horaInicio, horaFin) {
    if (!fecha || !horaInicio || !horaFin) {
      throw Object.assign(new Error("Faltan datos obligatorios de la reserva"), { statusCode: 400 });
    }
    if (horaFin <= horaInicio) {
      throw Object.assign(new Error("La hora de fin debe ser posterior a la hora de inicio"), { statusCode: 400 });
    }
  }

  async _acquireLock(areaId, fecha, horaInicio, horaFin) {
    const key = lockKey(areaId, fecha, horaInicio, horaFin);
    const token = crypto.randomUUID();
    const acquired = await this.redis.set(key, token, "NX", "EX", LOCK_TTL_SECONDS);
    if (!acquired) {
      throw Object.assign(new Error("Este horario ya no está disponible"), { statusCode: 409 });
    }
    return key;
  }

  async create(buildingId, data) {
    this._validateHorario(data.fecha, data.horaInicio, data.horaFin);
    if (!data.areaId || !data.unidadId) {
      throw Object.assign(new Error("Faltan datos obligatorios de la reserva"), { statusCode: 400 });
    }

    const area = await this.commonAreaRepository.findById(buildingId, data.areaId);
    if (!area) throw Object.assign(new Error("Área común no encontrada"), { statusCode: 404 });
    if (area.estado !== "activa") {
      throw Object.assign(new Error("El área común no está activa"), { statusCode: 400 });
    }

    // Fase 1: la unidad es texto libre capturado en el formulario (ej. "Apto
    // 201"), no hay selector contra el maestro de unidades. Ese mismo texto
    // es el que queda como "residente" para el Chatbot RAG.
    const unidadId = String(data.unidadId).trim();
    if (!unidadId) {
      throw Object.assign(new Error("Faltan datos obligatorios de la reserva"), { statusCode: 400 });
    }

    // Fast-path: lock distribuido en Redis evita tocar la BD ante una colisión
    // evidente (QA-01, < 1s). Si Redis está deshabilitado (cliente no-op), el
    // "lock" siempre se concede y el control real recae en la transacción de
    // Postgres de abajo (QA-05).
    const key = await this._acquireLock(area.id, data.fecha, data.horaInicio, data.horaFin);
    try {
      const row = await this.reservaRepository.createConfirmed(buildingId, {
        areaId: area.id,
        unidadId,
        area: area.nombre,
        residente: unidadId,
        fecha: data.fecha,
        horaInicio: data.horaInicio,
        horaFin: data.horaFin,
      });
      await this.disponibilidadService.invalidate(area.id, data.fecha);
      return toDTO({ ...row, area_nombre: area.nombre });
    } finally {
      await this.redis.del(key);
    }
  }

  async update(buildingId, id, data) {
    this._validateHorario(data.fecha, data.horaInicio, data.horaFin);

    const existing = await this.reservaRepository.findByIdAndBuilding(buildingId, id);
    if (!existing) throw Object.assign(new Error("Reserva no encontrada"), { statusCode: 404 });
    if (existing.estado !== "confirmada") {
      throw Object.assign(new Error("La reserva no está activa"), { statusCode: 400 });
    }
    if (computeEstado(existing) !== "activa") {
      throw Object.assign(new Error("La reserva ya fue completada y no se puede modificar"), { statusCode: 400 });
    }

    const existingFecha = formatFecha(existing.fecha);
    const key = await this._acquireLock(existing.areaId, data.fecha, data.horaInicio, data.horaFin);
    try {
      await this.reservaRepository.updateConfirmed(buildingId, id, data);
      await this.disponibilidadService.invalidate(existing.areaId, existingFecha);
      await this.disponibilidadService.invalidate(existing.areaId, data.fecha);
      const updated = await this.reservaRepository.findByIdAndBuilding(buildingId, id);
      return toDTO(updated);
    } finally {
      await this.redis.del(key);
    }
  }

  async cancel(buildingId, id) {
    const existing = await this.reservaRepository.findByIdAndBuilding(buildingId, id);
    if (!existing) throw Object.assign(new Error("Reserva no encontrada"), { statusCode: 404 });

    const row = await this.reservaRepository.cancel(buildingId, id);
    if (!row) {
      throw Object.assign(new Error("La reserva ya está cancelada"), { statusCode: 400 });
    }

    // Invalidación inmediata del caché para liberar el horario (QA-04).
    await this.disponibilidadService.invalidate(existing.areaId, formatFecha(existing.fecha));
  }
}

module.exports = ReservasService;
