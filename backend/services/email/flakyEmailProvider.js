// services/email/flakyEmailProvider.js — Proveedor controlable para demostrar el Circuit Breaker (0.8.6)
// Se activa con EMAIL_PROVIDER=flaky-demo. Permite simular la caída del proveedor real
// (latencia por encima del timeout del breaker) desde /dev/email-provider, sin tocar el
// flujo normal de invitación/recuperación de contraseña.
let failing = false;

function setFailing(value) {
  failing = value;
}

function isFailing() {
  return failing;
}

async function send({ to, subject, text }) {
  if (failing) {
    // Se demora más que el timeout del breaker (3000 ms) para forzar el fallo real.
    await new Promise((resolve) => setTimeout(resolve, 4000));
    throw new Error("Proveedor de email no disponible (simulado para demo 0.8.6)");
  }
  console.log("──────── ✉️  Correo (flaky-demo, proveedor OK) ────────");
  console.log("Para:    ", to);
  console.log("Asunto:  ", subject);
  console.log(text);
  console.log("────────────────────────────────────────");
  return { accepted: [to] };
}

module.exports = { send, setFailing, isFailing };
