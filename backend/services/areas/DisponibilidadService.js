// services/areas/DisponibilidadService.js — Módulo 6: Disponibilidad de espacios (HU-03)
// Cachea en Redis (area:{id}:fecha:{fecha}) con TTL corto (QA-02: refresco < 2s).
// Si hay miss o Redis está caído (REDIS_ENABLED=false → cliente no-op), recalcula
// siempre desde PostgreSQL (QA-05).
const CACHE_TTL_SECONDS = 2;
const SLOT_MINUTES = 60;

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function toHHMM(minutes) {
  const h = String(Math.floor(minutes / 60)).padStart(2, "0");
  const m = String(minutes % 60).padStart(2, "0");
  return `${h}:${m}`;
}

function buildSlots(franjaInicio, franjaFin) {
  const start = toMinutes(franjaInicio);
  const end = toMinutes(franjaFin);
  const slots = [];
  for (let t = start; t + SLOT_MINUTES <= end; t += SLOT_MINUTES) {
    slots.push({ horaInicio: toHHMM(t), horaFin: toHHMM(t + SLOT_MINUTES) });
  }
  return slots;
}

function cacheKey(areaId, fecha) {
  return `area:${areaId}:fecha:${fecha}`;
}

class DisponibilidadService {
  constructor(commonAreaRepository, reservaRepository, redisClient) {
    this.commonAreaRepository = commonAreaRepository;
    this.reservaRepository = reservaRepository;
    this.redis = redisClient;
  }

  async getSlots(buildingId, areaId, { fecha }) {
    if (!fecha) return [];

    const key = cacheKey(areaId, fecha);
    try {
      const cached = await this.redis.get(key);
      if (cached) return JSON.parse(cached);
    } catch (_) {
      // Redis caído o valor corrupto: seguir con el cálculo desde Postgres (QA-05).
    }

    const area = await this.commonAreaRepository.findById(buildingId, areaId);
    if (!area) {
      throw Object.assign(new Error("Área común no encontrada"), { statusCode: 404 });
    }

    const slots = buildSlots(area.franja_inicio, area.franja_fin);
    if (slots.length === 0) return [];

    const ocupados = await this.reservaRepository.findActiveSlots(areaId, fecha);
    const ocupadosSet = new Set(ocupados.map((r) => `${r.horaInicio}-${r.horaFin}`));

    const horarios = slots.map((s) => ({
      horario: `${s.horaInicio} - ${s.horaFin}`,
      horaInicio: s.horaInicio,
      horaFin: s.horaFin,
      estado: ocupadosSet.has(`${s.horaInicio}-${s.horaFin}`) ? "ocupado" : "libre",
    }));

    try {
      await this.redis.setex(key, CACHE_TTL_SECONDS, JSON.stringify(horarios));
    } catch (_) {
      // Redis caído: no bloquea la respuesta, simplemente no queda cacheada.
    }

    return horarios;
  }

  async invalidate(areaId, fecha) {
    try {
      await this.redis.del(cacheKey(areaId, fecha));
    } catch (_) {
      // Redis caído: nada que invalidar.
    }
  }
}

module.exports = DisponibilidadService;
