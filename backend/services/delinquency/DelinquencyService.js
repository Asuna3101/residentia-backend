// services/delinquency/DelinquencyService.js — Módulo 5: Morosidad
const { classify } = require("./classification");

class DelinquencyService {
  constructor(deudaRepository, emailClient) {
    this.deudaRepository = deudaRepository;
    this.emailClient = emailClient;
  }

  async getAll(buildingId, { sortBy } = {}) {
    const records = await this.deudaRepository.findAllByBuilding(buildingId, { sortBy });
    return records.map((r) => this._withClasificacion(r, buildingId));
  }

  async findByResidenteOrUnidad(buildingId, term) {
    return this.deudaRepository.findByResidenteOrUnidad(buildingId, term);
  }

  async getByUnit(buildingId, unidad) {
    const historial = await this.deudaRepository.findByUnidad(buildingId, unidad);
    if (historial.length === 0) return null;

    const conClasificacion = historial.map((r) => this._withClasificacion(r, buildingId));
    const pendientes = conClasificacion.filter((d) => d.estado === "pendiente");
    const totalAdeudado = pendientes.reduce((sum, d) => sum + Number(d.monto), 0);

    return {
      unidad,
      residente: historial[0].residente,
      pendientes,
      historial: conClasificacion,
      totalAdeudado,
    };
  }

  async getAlerts(buildingId) {
    const all = await this.deudaRepository.findAllByBuilding(buildingId);
    return all
      .filter((d) => d.estado === "pendiente" && d.diasAtraso > 0)
      .map((r) => this._withClasificacion(r, buildingId));
  }

  async getReport(buildingId) {
    const all = await this.deudaRepository.findAllByBuilding(buildingId);
    const morosos = all.filter((d) => d.estado === "pendiente" && d.diasAtraso > 0);
    const montoTotal = morosos.reduce((sum, d) => sum + Number(d.monto), 0);
    const porClasificacion = { "Crítico": 0, "Moderado": 0, "Reciente": 0 };
    for (const d of morosos) {
      const c = classify(d.diasAtraso, buildingId);
      if (c) porClasificacion[c] += 1;
    }
    return { totalMorosos: morosos.length, montoTotal, porClasificacion };
  }

  // RF06 — ADR-MOR-05: reutiliza el emailClient compartido (mismo Circuit Breaker que Auth).
  // Nunca lanza: cada unidad se procesa de forma independiente y se reporta el resultado.
  async sendAlert(buildingId, unidades) {
    const lista = (Array.isArray(unidades) ? unidades : [unidades]).filter(Boolean);
    const resultado = { enviados: [], sinCorreo: [], fallidos: [] };

    for (const unidad of lista) {
      const registros = await this.deudaRepository.findByUnidad(buildingId, unidad);
      const pendiente = registros.find((d) => d.estado === "pendiente");
      if (!pendiente) continue;

      if (!pendiente.residenteEmail) {
        resultado.sinCorreo.push(unidad);
        continue;
      }

      try {
        await this.emailClient.sendEmail({
          to: pendiente.residenteEmail,
          subject: "Recordatorio de pago pendiente — ResidentIA",
          text: `Hola ${pendiente.residente}, tienes una cuota pendiente de $${Number(pendiente.monto).toFixed(2)} ` +
            `correspondiente al periodo ${pendiente.periodo} (${pendiente.diasAtraso} días de atraso). ` +
            `Por favor regulariza tu pago a la brevedad.`,
        });
        resultado.enviados.push(unidad);
      } catch {
        resultado.fallidos.push(unidad);
      }
    }

    return resultado;
  }

  async registerPayment(buildingId, deudaId) {
    const registro = await this.deudaRepository.markAsPaid(deudaId);
    if (!registro || registro.buildingId !== buildingId) {
      throw Object.assign(new Error("Deuda no encontrada"), { statusCode: 404 });
    }
    return registro;
  }

  _withClasificacion(record, buildingId) {
    const plain = typeof record.get === "function" ? record.get({ plain: true }) : record;
    return { ...plain, clasificacion: classify(plain.diasAtraso, buildingId) };
  }
}

module.exports = DelinquencyService;
