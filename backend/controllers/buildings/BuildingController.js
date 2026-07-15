// controllers/buildings/BuildingController.js — Módulo 2: Mis Edificios
class BuildingController {
  constructor(buildingService) {
    this.buildingService = buildingService;
  }

  async getAll(req, res, next) {
    try {
      const buildings = await this.buildingService.getAllByAdmin(req.user.id);
      res.status(200).json({ buildings });
    } catch (error) {
      next(error);
    }
  }

  async create(req, res, next) {
    try {
      const building = await this.buildingService.create(req.user.id, req.body);
      res.status(201).json({ building });
    } catch (error) {
      next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const building = await this.buildingService.getById(req.params.id, req.user.id);
      res.status(200).json({ building });
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      const building = await this.buildingService.update(req.params.id, req.user.id, req.body);
      res.status(200).json({ building });
    } catch (error) {
      next(error);
    }
  }

  async deactivate(req, res, next) {
    try {
      await this.buildingService.deactivate(req.params.id, req.user.id);
      res.status(200).json({ message: "Edificio desactivado" });
    } catch (error) {
      next(error);
    }
  }

  async selectActive(req, res, next) {
    try {
      await this.buildingService.setActive(req.params.id, req.user.id);
      res.status(200).json({ message: "Edificio activo actualizado" });
    } catch (error) {
      next(error);
    }
  }

  async importUnits(req, res, next) {
    try {
      const result = await this.buildingService.importUnitsFromExcel(req.params.id, req.file);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = BuildingController;
