// routes/financial.routes.js — Módulo 4: Financiero
const express = require("express");

function setupFinancialRoutes(financialController, authMiddleware) {
  const router = express.Router();

  // Recibos e Ingresos
  router.get("/recibos", authMiddleware, (req, res, next) => financialController.getRecibos(req, res, next));
  router.post("/recibos", authMiddleware, (req, res, next) => financialController.createRecibo(req, res, next));
  router.patch("/recibos/:id/pago", authMiddleware, (req, res, next) => financialController.registrarPago(req, res, next));
  router.get("/recibos/:id/comprobante", authMiddleware, (req, res, next) => financialController.getComprobante(req, res, next));

  // Fondo de Reserva
  router.get("/fondo/movimientos", authMiddleware, (req, res, next) => financialController.getFondoMovimientos(req, res, next));
  router.post("/fondo/movimientos", authMiddleware, (req, res, next) => financialController.registrarMovimientoFondo(req, res, next));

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
