// controllers/comunicados/ComunicadosController.js — Módulo 8: Comunicados con IA
class ComunicadosController {
  constructor(comunicadosService) {
    this.comunicadosService = comunicadosService;
  }

  async generate(req, res, next) {
    try {
      const buildingId = req.headers["x-building-id"];
      const comunicado = await this.comunicadosService.generate(buildingId, req.body);
      res.status(200).json({ comunicado });
    } catch (error) { next(error); }
  }

  async publish(req, res, next) {
    try {
      const result = await this.comunicadosService.publish(
        req.body.comunicadoId,
        req.user.id,
        req.body.content
      );
      res.status(200).json(result);
    } catch (error) { next(error); }
  }

  async getAll(req, res, next) {
    try {
      const comunicados = await this.comunicadosService.getAll(req.headers["x-building-id"]);
      res.status(200).json({ comunicados });
    } catch (error) { next(error); }
  }
}

module.exports = ComunicadosController;
