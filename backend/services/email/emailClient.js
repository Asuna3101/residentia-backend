// services/email/emailClient.js — Módulo 1: envío de correo protegido por Circuit Breaker
// ADR-AU-03 (8.6): interacción directa con el proveedor, protegida con Circuit Breaker
// (timeout 3s, apertura al 50% de fallos) en lugar de infraestructura Publicar-Suscribir.
// Ver también 0.8.6 (tema individual de Circuit Breaker).
const CircuitBreaker = require("opossum");
const devEmailProvider = require("./devEmailProvider");
const flakyEmailProvider = require("./flakyEmailProvider");

function resolveProvider() {
  switch (process.env.EMAIL_PROVIDER) {
    // Punto de extensión: agregar aquí "resend" / "sendgrid" / "smtp" con sus propias
    // credenciales cuando el equipo tenga un proveedor real configurado.
    case "flaky-demo":
      // Solo para la demo del Circuit Breaker (0.8.6) — ver routes/devCircuitBreaker.routes.js
      return flakyEmailProvider;
    case "dev":
    default:
      return devEmailProvider;
  }
}

const provider = resolveProvider();

const breaker = new CircuitBreaker(provider.send.bind(provider), {
  timeout: 3000,
  errorThresholdPercentage: 50,
  resetTimeout: 10000,
});

// Fallback: cola en memoria para reintento manual/automático (trade-off aceptado en
// 0.8.6 y 11.2 — se pierde ante un reinicio del servidor; migrar a BullMQ es trabajo futuro).
const pendingQueue = [];

breaker.fallback((message) => {
  pendingQueue.push({ ...message, queuedAt: new Date() });
  console.warn("⚠ Circuit Breaker abierto/timeout: correo encolado para reintento ->", message.to);
  return { queued: true };
});

breaker.on("open", () => console.log("[CB] OPEN — rechazando llamadas al proveedor de email"));
breaker.on("halfOpen", () => console.log("[CB] HALF-OPEN — probando una llamada de prueba"));
breaker.on("close", () => console.log("[CB] CLOSED — proveedor de email recuperado"));

async function sendEmail(message) {
  return breaker.fire(message);
}

function getPendingQueue() {
  return pendingQueue;
}

module.exports = { sendEmail, getPendingQueue, breaker };
