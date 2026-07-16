// routes/financial.routes.js — Módulo 4: Financiero
const express = require("express");

function setupFinancialRoutes(financialController, authMiddleware) {
  const router = express.Router();

  // Recibos
  router.get("/receipts", authMiddleware, (req, res, next) => financialController.getReceipts(req, res, next));
  router.post("/receipts", authMiddleware, (req, res, next) => financialController.createReceipt(req, res, next));
  router.get("/receipts/:id", authMiddleware, (req, res, next) => financialController.getReceiptById(req, res, next));

  // Fondo de mantenimiento
  router.get("/funds", authMiddleware, (req, res, next) => financialController.getFunds(req, res, next));
  router.post("/funds", authMiddleware, (req, res, next) => financialController.registerFundMovement(req, res, next));

  // Consumos (agua, luz)
  router.get("/utilities", authMiddleware, (req, res, next) => financialController.getUtilities(req, res, next));
  router.post("/utilities", authMiddleware, (req, res, next) => financialController.registerUtility(req, res, next));
  router.put("/utilities/:id", authMiddleware, (req, res, next) => financialController.updateUtility(req, res, next));

  // Mantenimientos
  router.get("/maintenance", authMiddleware, (req, res, next) => financialController.getMaintenance(req, res, next));
  router.post("/maintenance", authMiddleware, (req, res, next) => financialController.createMaintenance(req, res, next));
  router.put("/maintenance/:id", authMiddleware, (req, res, next) => financialController.updateMaintenance(req, res, next));

  return router;
}

module.exports = setupFinancialRoutes;
