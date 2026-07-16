// services/delinquency/classification.js — Módulo 5: Política de clasificación de morosidad (ADR-MOR-06)
// Política por defecto: Reciente (1-30 días), Moderado (31-60 días), Crítico (61+ días).
// Punto de extensión: agregar aquí un override por buildingId sin tocar el resto del módulo,
// p. ej. POLICY_BY_BUILDING["<uuid>"] = { reciente: 1, moderado: 20, critico: 45 }.
const DEFAULT_POLICY = { reciente: 1, moderado: 31, critico: 61 };

const POLICY_BY_BUILDING = {};

function getPolicy(buildingId) {
  return POLICY_BY_BUILDING[buildingId] || DEFAULT_POLICY;
}

function classify(diasAtraso, buildingId) {
  const dias = Number(diasAtraso) || 0;
  if (dias <= 0) return null;
  const policy = getPolicy(buildingId);
  if (dias >= policy.critico) return "Crítico";
  if (dias >= policy.moderado) return "Moderado";
  return "Reciente";
}

module.exports = { classify, getPolicy, DEFAULT_POLICY };
