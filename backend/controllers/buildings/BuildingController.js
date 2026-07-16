// controllers/buildings/BuildingController.js — Módulo 2: Mis Edificios
class BuildingController {
  constructor(buildingService, importService) {
    this.buildingService = buildingService;
    this.importService = importService;
  }

  async getAll(req, res, next) {
    try {
      const buildings = await this.buildingService.getAllByAdmin(req.user);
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
      const building = await this.buildingService.getById(req.params.id, req.user);
      res.status(200).json({ building });
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      const building = await this.buildingService.update(req.params.id, req.user, req.body);
      res.status(200).json({ building });
    } catch (error) {
      next(error);
    }
  }

  async deactivate(req, res, next) {
    try {
      await this.buildingService.deactivate(req.params.id, req.user);
      res.status(200).json({ message: "Edificio desactivado" });
    } catch (error) {
      next(error);
    }
  }

  async selectActive(req, res, next) {
    try {
      const building = await this.buildingService.setActive(req.params.id, req.user);
      res.status(200).json({ building });
    } catch (error) {
      next(error);
    }
  }

  async importUnits(req, res, next) {
    try {
      const result = await this.importService.processExcel(req.params.id, req.file);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async getUnits(req, res, next) {
    try {
      const units = await this.buildingService.getUnits(req.params.id, req.user);
      res.status(200).json({ units });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = BuildingController;
