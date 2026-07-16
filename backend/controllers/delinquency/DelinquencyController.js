// controllers/delinquency/DelinquencyController.js — Módulo 5: Morosidad
class DelinquencyController {
  constructor(delinquencyService) {
    this.delinquencyService = delinquencyService;
  }

  async getAll(req, res, next) {
    try {
      const buildingId = req.headers["x-building-id"];
      const records = await this.delinquencyService.getAll(buildingId, { sortBy: req.query.sort });
      res.status(200).json({ records });
    } catch (error) { next(error); }
  }

  async getAlerts(req, res, next) {
    try {
      const alerts = await this.delinquencyService.getAlerts(req.headers["x-building-id"]);
      res.status(200).json({ alerts });
    } catch (error) { next(error); }
  }

  async getReport(req, res, next) {
    try {
      const report = await this.delinquencyService.getReport(req.headers["x-building-id"]);
      res.status(200).json({ report });
    } catch (error) { next(error); }
  }

  async getByUnit(req, res, next) {
    try {
      const record = await this.delinquencyService.getByUnit(req.headers["x-building-id"], req.params.unidad);
      res.status(200).json({ record });
    } catch (error) { next(error); }
  }

  async sendAlert(req, res, next) {
    try {
      const unidades = Array.isArray(req.body.unidades) ? req.body.unidades : [];
      const resultado = await this.delinquencyService.sendAlert(req.headers["x-building-id"], unidades);
      res.status(200).json({ message: "Recordatorios procesados", ...resultado });
    } catch (error) { next(error); }
  }

  async registerPayment(req, res, next) {
    try {
      const record = await this.delinquencyService.registerPayment(req.headers["x-building-id"], req.params.id);
      res.status(200).json({ record });
    } catch (error) { next(error); }
  }
}

module.exports = DelinquencyController;
