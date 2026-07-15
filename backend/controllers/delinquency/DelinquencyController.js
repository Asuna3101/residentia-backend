// controllers/delinquency/DelinquencyController.js — Módulo 5: Morosidad
class DelinquencyController {
  constructor(delinquencyService) {
    this.delinquencyService = delinquencyService;
  }

  async getAll(req, res, next) {
    try {
      const records = await this.delinquencyService.getAll(req.headers["x-building-id"]);
      res.status(200).json({ records });
    } catch (error) { next(error); }
  }

  async getByUnit(req, res, next) {
    try {
      const record = await this.delinquencyService.getByUnit(req.params.unitId);
      res.status(200).json({ record });
    } catch (error) { next(error); }
  }

  async sendAlert(req, res, next) {
    try {
      await this.delinquencyService.sendAlert(req.body.unitId);
      res.status(200).json({ message: "Alerta enviada" });
    } catch (error) { next(error); }
  }
}

module.exports = DelinquencyController;
