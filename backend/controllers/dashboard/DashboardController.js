// controllers/dashboard/DashboardController.js — Módulo 3: Dashboard
class DashboardController {
  constructor(dashboardService) {
    this.dashboardService = dashboardService;
  }

  async getSummary(req, res, next) {
    try {
      const buildingId = req.headers["x-building-id"];
      const summary = await this.dashboardService.getSummary(buildingId);
      res.status(200).json({ summary });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = DashboardController;
