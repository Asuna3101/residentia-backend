// controllers/financial/FinancialController.js — Módulo 4: Financiero
class FinancialController {
  constructor(recibosService, fondoService, consumosService, mantenimientosService, comprobanteService) {
    this.recibosService = recibosService;
    this.fondoService = fondoService;
    this.consumosService = consumosService;
    this.mantenimientosService = mantenimientosService;
    this.comprobanteService = comprobanteService;
  }

  async getRecibos(req, res, next) {
    try {
      const recibos = await this.recibosService.getAll(req.headers["x-building-id"], req.query.periodo);
      res.status(200).json({ recibos });
    } catch (error) { next(error); }
  }

  async createRecibo(req, res, next) {
    try {
      const recibo = await this.recibosService.create(req.headers["x-building-id"], req.body);
      res.status(201).json(recibo);
    } catch (error) { next(error); }
  }

  async registrarPago(req, res, next) {
    try {
      const recibo = await this.recibosService.registrarPago(req.headers["x-building-id"], req.params.id, req.body.monto);
      res.status(200).json(recibo);
    } catch (error) { next(error); }
  }

  async getComprobante(req, res, next) {
    try {
      const recibo = await this.recibosService.getById(req.headers["x-building-id"], req.params.id);
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename=comprobante-${recibo.id}.pdf`);
      this.comprobanteService.generate(recibo, res);
    } catch (error) { next(error); }
  }

  async getFondoMovimientos(req, res, next) {
    try {
      const movimientos = await this.fondoService.getMovimientos(req.headers["x-building-id"], req.query.tipo);
      res.status(200).json({ movimientos });
    } catch (error) { next(error); }
  }

  async registrarMovimientoFondo(req, res, next) {
    try {
      const movimiento = await this.fondoService.registrarMovimiento(req.headers["x-building-id"], req.body);
      res.status(201).json(movimiento);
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
