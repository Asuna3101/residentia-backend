// utils/withTimeout.js — Táctica de disponibilidad: tiempo de espera (TACT-01)
// Evita que una consulta a una fuente de datos deje al chatbot esperando indefinidamente.
function withTimeout(promise, ms, label) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Tiempo de espera agotado consultando ${label}`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

module.exports = { withTimeout };
