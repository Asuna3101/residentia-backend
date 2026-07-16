// routes/devCircuitBreaker.routes.js — Demo en vivo del Circuit Breaker de correo (ADR-AU-03 / 0.8.6)
// Solo para exposición/demo: no requiere sesión, no forma parte de ningún módulo funcional,
// y no se registra si NODE_ENV=production (ver routes/index.js).
const express = require("express");
const cors = require("cors");
const flakyEmailProvider = require("../services/email/flakyEmailProvider");
const emailClient = require("../services/email/emailClient");

function breakerState() {
  const { breaker } = emailClient;
  return {
    state: breaker.opened ? "open" : breaker.halfOpen ? "halfOpen" : "closed",
    stats: {
      fires: breaker.stats.fires,
      successes: breaker.stats.successes,
      failures: breaker.stats.failures,
      rejects: breaker.stats.rejects,
      fallbacks: breaker.stats.fallbacks,
    },
    pendingQueue: emailClient.getPendingQueue().length,
    providerFailing: flakyEmailProvider.isFailing(),
  };
}

function setupDevCircuitBreakerRoutes() {
  const router = express.Router();

  // CORS permisivo solo para esta demo (sin sesión, sin datos sensibles) — permite abrir
  // el dashboard en 0.8.6/demo/index.html sin depender del origin del frontend real.
  router.use(cors({ origin: true }));

  router.get("/status", (req, res) => {
    res.status(200).json(breakerState());
  });

  router.post("/fail", (req, res) => {
    flakyEmailProvider.setFailing(true);
    res.status(200).json({ message: "Proveedor de email simulando caída", ...breakerState() });
  });

  router.post("/recover", (req, res) => {
    flakyEmailProvider.setFailing(false);
    res.status(200).json({ message: "Proveedor de email recuperado", ...breakerState() });
  });

  // Dispara un envío de prueba contra el proveedor actual (falla o no según /fail /recover)
  router.post("/send-test", async (req, res) => {
    try {
      const result = await emailClient.sendEmail({
        to: "demo@residentia.pe",
        subject: "Prueba Circuit Breaker",
        text: "Correo de prueba para la demo del Circuit Breaker (0.8.6).",
      });
      res.status(200).json({ result, ...breakerState() });
    } catch (error) {
      res.status(200).json({ error: error.message, ...breakerState() });
    }
  });

  return router;
}

module.exports = setupDevCircuitBreakerRoutes;
