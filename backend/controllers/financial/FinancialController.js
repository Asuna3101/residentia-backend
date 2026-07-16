// controllers/financial/FinancialController.js — Módulo 4: Financiero
class FinancialController {
  constructor(recibosService, fondoService, consumosService, mantenimientosService) {
    this.recibosService = recibosService;
    this.fondoService = fondoService;
    this.consumosService = consumosService;
    this.mantenimientosService = mantenimientosService;
  }

  async getReceipts(req, res, next) {
    try {
      const receipts = await this.recibosService.getAll(req.headers["x-building-id"]);
      res.status(200).json({ receipts });
    } catch (error) { next(error); }
  }

  async createReceipt(req, res, next) {
    try {
      const receipt = await this.recibosService.create(req.headers["x-building-id"], req.body);
      res.status(201).json({ receipt });
    } catch (error) { next(error); }
  }

  async getReceiptById(req, res, next) {
    try {
      const receipt = await this.recibosService.getById(req.params.id);
      res.status(200).json({ receipt });
    } catch (error) { next(error); }
  }

  async getFunds(req, res, next) {
    try {
      const funds = await this.fondoService.getBalance(req.headers["x-building-id"]);
      res.status(200).json({ funds });
    } catch (error) { next(error); }
  }

  async registerFundMovement(req, res, next) {
    try {
      const movement = await this.fondoService.registerMovement(req.headers["x-building-id"], req.body);
      res.status(201).json({ movement });
    } catch (error) { next(error); }
  }

  async getUtilities(req, res, next) {
    try {
      const result = await this.consumosService.getAll(req.headers["x-building-id"], req.query);
      res.status(200).json(result);
    } catch (error) { next(error); }
  }

  async registerUtility(req, res, next) {
    try {
      const utility = await this.consumosService.register(req.headers["x-building-id"], req.body);
      res.status(201).json({ utility });
    } catch (error) { next(error); }
  }

  async updateUtility(req, res, next) {
    try {
      const utility = await this.consumosService.update(
        req.headers["x-building-id"],
        req.params.id,
        req.body,
        req.user.id
      );
      res.status(200).json({ utility });
    } catch (error) { next(error); }
  }

  async getMaintenance(req, res, next) {
    try {
      const result = await this.mantenimientosService.getAll(req.headers["x-building-id"], req.query);
      res.status(200).json(result);
    } catch (error) { next(error); }
  }

  async createMaintenance(req, res, next) {
    try {
      const maintenance = await this.mantenimientosService.create(req.headers["x-building-id"], req.body);
      res.status(201).json({ maintenance });
    } catch (error) { next(error); }
  }

  async updateMaintenance(req, res, next) {
    try {
      const maintenance = await this.mantenimientosService.update(
        req.headers["x-building-id"],
        req.params.id,
        req.body,
        req.user.id
      );
      res.status(200).json({ maintenance });
    } catch (error) { next(error); }
  }
}

module.exports = FinancialController;
