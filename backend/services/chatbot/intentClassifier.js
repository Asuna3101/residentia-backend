// services/chatbot/intentClassifier.js — Módulo 7: Clasificador de intención (RF01-CA02)
// Motor 100% local, basado en reglas/palabras clave (sin LLM ni servicios externos).
// Aislado en su propio archivo a propósito (TACT-02 — disminuir acoplamiento,
// facilita mantener/probar las reglas de intención por separado).
const { normalize, tokenize } = require("../../utils/textNormalize");

const KEYWORDS = {
  saludo: ["hola", "buenas", "buenos dias", "buenas tardes", "buenas noches", "hey", "que tal", "saludos"],
  consulta_morosidad: [
    "moros", "deuda", "adeuda", "pendient", "atras", "cuota", "vencid", "debe", "deben", "pagar",
  ],
  consulta_pagos: ["recibo", "comprobante", "boleta", "abon", "pago"],
  consulta_fondo: ["fondo"],
  consulta_reservas: [
    "reserva", "disponib", "area comun", "areas comunes", "quincho", "salon", "gimnasio",
    "piscina", "parrilla", "bbq", "horario",
  ],
  consulta_documento: [
    "reglamento", "norma", "articulo", "acta", "comunicado", "regla", "permitid", "prohibid",
    "mascota", "ruido",
  ],
};

const AREA_KEYWORDS = ["quincho", "salon", "gimnasio", "piscina", "parrilla", "bbq"];

function matchesAny(normalizedMessage, keywords) {
  return keywords.some((kw) => normalizedMessage.includes(kw));
}

// Extrae un número de unidad/departamento mencionado en el mensaje, si existe.
// Primero intenta un patrón estructurado ("depto 302", "unidad 302", "#302") y,
// si no lo encuentra, cae a cualquier número suelto (p. ej. "¿y el 302?", "¿debe
// algo el 105?") — así el administrador no necesita usar comandos técnicos (RF01-CA01).
function extractEntity(message) {
  const structured = message.match(/(?:depto\.?|departamento|unidad|n[uú]mero|#)\s*([a-z0-9-]+)/i);
  if (structured) return structured[1];
  // Evita confundir el número de un umbral ("más de 15 días/meses") con un
  // número de unidad/departamento.
  const withoutThreshold = message.replace(/m[aá]s de\s+\d+\s*(d[ií]as?|meses?)/gi, "");
  const bareNumber = withoutThreshold.match(/\b\d{2,6}\b/);
  return bareNumber ? bareNumber[0] : null;
}

// Extrae el área común mencionada en el mensaje, si existe.
function extractArea(message) {
  const normalized = normalize(message);
  return AREA_KEYWORDS.find((area) => normalized.includes(area)) || null;
}

// Un mensaje corto sin intención clara probablemente sea continuación de la
// consulta anterior (p. ej. "¿y el 305?") — TACT-06 seguimiento de conversación.
function looksLikeFollowUp(message) {
  const tokens = tokenize(message);
  return tokens.length > 0 && tokens.length <= 5;
}

function classify(message) {
  const normalized = normalize(message);
  const tokens = tokenize(message);
  const entity = extractEntity(message);

  if (tokens.length === 0) return { intent: "desconocido", entity };

  const isMorosidad = matchesAny(normalized, KEYWORDS.consulta_morosidad);
  const isPagos = matchesAny(normalized, KEYWORDS.consulta_pagos);
  const isFondo = matchesAny(normalized, KEYWORDS.consulta_fondo);
  const isReservas = matchesAny(normalized, KEYWORDS.consulta_reservas);
  const isDocumento = matchesAny(normalized, KEYWORDS.consulta_documento);
  const isSaludo = matchesAny(normalized, KEYWORDS.saludo);
  const isResumen = normalized.includes("resum");

  if (isResumen && isMorosidad) return { intent: "resumen_morosidad", entity };
  if (isResumen && isPagos) return { intent: "resumen_pagos", entity };
  // Igual que abajo con isFondo/isReservas: "resumen del fondo de reserva"
  // contiene "reserva", así que sin esta prioridad caería en resumen_reservas.
  // No existe un intent "resumen_fondo" propio (el saldo del fondo ya es un
  // valor agregado único, no requiere una variante de resumen aparte).
  if (isResumen && isFondo) return { intent: "consulta_fondo", entity };
  if (isResumen && isReservas) return { intent: "resumen_reservas", entity };
  // isFondo se evalúa antes que isReservas: "fondo de reserva" contiene la
  // palabra "reserva" y sin esta prioridad se clasificaría como consulta_reservas.
  if (isFondo) return { intent: "consulta_fondo", entity };
  if (isMorosidad) return { intent: "consulta_morosidad", entity };
  if (isPagos) return { intent: "consulta_pagos", entity };
  if (isReservas) return { intent: "consulta_reservas", entity };
  if (isDocumento) return { intent: "consulta_documento", entity };
  if (isSaludo && tokens.length <= 4) return { intent: "saludo", entity: null };

  return { intent: "desconocido", entity };
}

module.exports = { classify, extractEntity, extractArea, looksLikeFollowUp };
