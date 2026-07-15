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
      const area = await this.espaciosService.update(req.params.id, req.body);
      res.status(200).json({ area });
    } catch (error) { next(error); }
  }

  async getAvailability(req, res, next) {
    try {
      const slots = await this.disponibilidadService.getSlots(req.params.id, req.query);
      res.status(200).json({ slots });
    } catch (error) { next(error); }
  }

  async getReservations(req, res, next) {
    try {
      const reservations = await this.reservasService.getAll(req.headers["x-building-id"]);
      res.status(200).json({ reservations });
    } catch (error) { next(error); }
  }

  async createReservation(req, res, next) {
    try {
      // ReservasService usa lock Redis para evitar solapamientos
      const reservation = await this.reservasService.create(req.body, req.user.id);
      res.status(201).json({ reservation });
    } catch (error) { next(error); }
  }

  async cancelReservation(req, res, next) {
    try {
      await this.reservasService.cancel(req.params.id, req.user.id);
      res.status(200).json({ message: "Reserva cancelada" });
    } catch (error) { next(error); }
  }
}

module.exports = AreasController;
