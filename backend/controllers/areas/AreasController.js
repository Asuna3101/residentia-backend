// controllers/areas/AreasController.js — Módulo 6: Áreas Comunes y Reservas
class AreasController {
  constructor(espaciosService, disponibilidadService, reservasService) {
    this.espaciosService = espaciosService;
    this.disponibilidadService = disponibilidadService;
    this.reservasService = reservasService;
  }

  async getAreas(req, res, next) {
    try {
      const areas = await this.espaciosService.getAll(req.headers["x-building-id"]);
      res.status(200).json({ areas });
    } catch (error) { next(error); }
  }

  async createArea(req, res, next) {
    try {
      const area = await this.espaciosService.create(req.headers["x-building-id"], req.body);
      res.status(201).json({ area });
    } catch (error) { next(error); }
  }

  async updateArea(req, res, next) {
    try {
      const area = await this.espaciosService.update(req.headers["x-building-id"], req.params.id, req.body);
      res.status(200).json({ area });
    } catch (error) { next(error); }
  }

  async getCocheras(req, res, next) {
    try {
      const cocheras = await this.espaciosService.getCocheras(req.headers["x-building-id"]);
      res.status(200).json({ cocheras });
    } catch (error) { next(error); }
  }

  async createCochera(req, res, next) {
    try {
      const cochera = await this.espaciosService.createCochera(req.headers["x-building-id"], req.body);
      res.status(201).json({ cochera });
    } catch (error) { next(error); }
  }

  async assignCochera(req, res, next) {
    try {
      const cochera = await this.espaciosService.assignCochera(
        req.headers["x-building-id"],
        req.params.id,
        req.body.unidadId
      );
      res.status(200).json({ cochera });
    } catch (error) { next(error); }
  }

  async getAvailability(req, res, next) {
    try {
      const horarios = await this.disponibilidadService.getSlots(
        req.headers["x-building-id"],
        req.params.id,
        req.query
      );
      res.status(200).json({ horarios });
    } catch (error) { next(error); }
  }

  async getReservations(req, res, next) {
    try {
      const reservas = await this.reservasService.list(req.headers["x-building-id"], req.query);
      res.status(200).json({ reservas });
    } catch (error) { next(error); }
  }

  async createReservation(req, res, next) {
    try {
      // ReservasService usa lock Redis para evitar solapamientos
      const reserva = await this.reservasService.create(req.headers["x-building-id"], req.body);
      res.status(201).json({ reserva });
    } catch (error) { next(error); }
  }

  async updateReservation(req, res, next) {
    try {
      const reserva = await this.reservasService.update(req.headers["x-building-id"], req.params.id, req.body);
      res.status(200).json({ reserva });
    } catch (error) { next(error); }
  }

  async cancelReservation(req, res, next) {
    try {
      await this.reservasService.cancel(req.headers["x-building-id"], req.params.id);
      res.status(200).json({ message: "Reserva cancelada" });
    } catch (error) { next(error); }
  }
}

module.exports = AreasController;
