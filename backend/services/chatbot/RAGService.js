// services/chatbot/RAGService.js — Módulo 7: Chatbot RAG (motor local, sin LLM externo)
//
// Arquitectura (ADR-RAG-01/02/03/07): la "recuperación" combina datos estructurados
// (deudas, reservas — vía servicios de otros módulos, ADR-RAG-02) y documentos
// (reglamentos/actas/comunicados — vía ChatRepository, búsqueda por palabras clave).
// La "generación" es local, con plantillas en español, sin llamar a ningún proveedor
// de IA externo. Cada acceso a una fuente está protegido con timeout + manejo de
// excepciones (TACT-01: disponibilidad/degradación).
const { classify, extractArea, looksLikeFollowUp } = require("./intentClassifier");
const { normalize } = require("../../utils/textNormalize");
const { withTimeout } = require("../../utils/withTimeout");

const DATA_TIMEOUT_MS = 4000;
const FOLLOW_UP_INTENTS = ["consulta_morosidad", "consulta_reservas"];

class RAGService {
  constructor(chatRepository, delinquencyService, reservasService) {
    this.chatRepository = chatRepository;
    this.delinquencyService = delinquencyService;
    this.reservasService = reservasService;
  }

  async chat(message, buildingId, userId) {
    const question = (message || "").trim();
    if (!question) {
      return this._respond({
        buildingId, userId, question,
        answer: "Escribe una pregunta para que pueda ayudarte.",
        intent: "desconocido", source: null, needsReview: false,
      });
    }

    let { intent, entity } = classify(question);

    // Seguimiento de conversación: un mensaje corto y ambiguo hereda la intención
    // de la última consulta (RF01-CA04 / TACT-06).
    if (intent === "desconocido" && looksLikeFollowUp(question)) {
      const last = await this._safeGetLastMessage(buildingId, userId);
      if (last && FOLLOW_UP_INTENTS.includes(last.intent)) {
        intent = last.intent;
        entity = entity || question;
      }
    }

    let result;
    switch (intent) {
      case "saludo":
        result = this._handleSaludo();
        break;
      case "consulta_morosidad":
        result = await this._handleConsultaMorosidad(buildingId, entity, question);
        break;
      case "resumen_morosidad":
        result = await this._handleResumenMorosidad(buildingId);
        break;
      case "consulta_reservas":
        result = await this._handleConsultaReservas(buildingId, question);
        break;
      case "resumen_reservas":
        result = await this._handleResumenReservas(buildingId);
        break;
      case "consulta_documento":
        result = await this._handleConsultaDocumento(buildingId, question);
        break;
      default:
        result = this._handleDesconocido();
    }

    return this._respond({ buildingId, userId, question, intent, ...result });
  }

  async indexDocuments({ title, category, content }, buildingId) {
    if (!title || !content) throw new Error("Se requiere título y contenido del documento.");
    const doc = await this.chatRepository.addDocument({ buildingId, title, category: category || "otro", content });
    return { id: doc.id, title: doc.title, category: doc.category, indexed: true };
  }

  async listDocuments(buildingId) {
    const docs = await this.chatRepository.listDocuments(buildingId);
    return docs.map((d) => ({ id: d.id, title: d.title, category: d.category, createdAt: d.createdAt }));
  }

  async getHistory(userId, buildingId) {
    const rows = await this.chatRepository.getHistory(buildingId, userId);
    return rows.map((r) => ({
      id: r.id, question: r.question, answer: r.answer,
      source: r.source, intent: r.intent, createdAt: r.createdAt,
    }));
  }

  // ── Handlers de intención ────────────────────────────────────────────────

  _handleSaludo() {
    return {
      answer: "¡Hola! Soy el asistente virtual del edificio. Puedo ayudarte a consultar morosidad y estado " +
        "financiero, reservas de áreas comunes, y documentos como el reglamento interno o actas. " +
        "¿En qué puedo ayudarte?",
      source: null,
      needsReview: false,
    };
  }

  _handleDesconocido() {
    return {
      answer: "No cuento con información suficiente para responder esa consulta. Puedo ayudarte con " +
        "morosidad, reservas de áreas comunes o documentos del edificio (reglamento, actas, comunicados). " +
        "¿Podrías reformular tu pregunta?",
      source: null,
      needsReview: true,
    };
  }

  async _handleConsultaMorosidad(buildingId, entity, rawMessage) {
    const FUENTE = "Base de datos: módulo financiero (deudas)";
    try {
      if (entity) {
        const deudas = await withTimeout(
          this.delinquencyService.findByResidenteOrUnidad(buildingId, entity),
          DATA_TIMEOUT_MS, "el módulo financiero"
        );
        if (deudas.length === 0) {
          return {
            answer: `No hay datos disponibles: no encontré deudas registradas para "${entity}".`,
            source: FUENTE, needsReview: false,
          };
        }
        const lines = deudas.map((d) => this._formatDeuda(d));
        return { answer: `Encontré lo siguiente:\n${lines.join("\n")}`, source: FUENTE, needsReview: false };
      }

      const threshold = this._extractDiasThreshold(rawMessage);
      const all = await withTimeout(this.delinquencyService.getAll(buildingId), DATA_TIMEOUT_MS, "el módulo financiero");
      let pendientes = all.filter((d) => d.estado === "pendiente");
      if (threshold) pendientes = pendientes.filter((d) => d.diasAtraso >= threshold);

      if (pendientes.length === 0) {
        return {
          answer: `No hay datos disponibles: no hay residentes morosos registrados${threshold ? ` con más de ${threshold} días de atraso` : ""}.`,
          source: FUENTE, needsReview: false,
        };
      }

      const top = pendientes.slice(0, 8);
      const lines = top.map((d) => this._formatDeuda(d));
      const extra = pendientes.length > top.length ? `\n…y ${pendientes.length - top.length} más.` : "";
      return {
        answer: `Residentes con cuotas pendientes${threshold ? ` (más de ${threshold} días de atraso)` : ""}:\n${lines.join("\n")}${extra}`,
        source: FUENTE, needsReview: false,
      };
    } catch (err) {
      return {
        answer: "No pude consultar el módulo financiero en este momento (servicio no disponible). Intenta nuevamente en unos segundos.",
        source: null, needsReview: true,
      };
    }
  }

  async _handleResumenMorosidad(buildingId) {
    const FUENTE = "Base de datos: módulo financiero (deudas)";
    try {
      const all = await withTimeout(this.delinquencyService.getAll(buildingId), DATA_TIMEOUT_MS, "el módulo financiero");
      const pendientes = all.filter((d) => d.estado === "pendiente");
      if (pendientes.length === 0) {
        return { answer: "No hay datos disponibles: no hay residentes con cuotas pendientes actualmente.", source: FUENTE, needsReview: false };
      }
      const total = pendientes.reduce((sum, d) => sum + Number(d.monto), 0);
      const peor = [...pendientes].sort((a, b) => b.diasAtraso - a.diasAtraso)[0];
      return {
        answer: `Resumen de morosidad: ${pendientes.length} residente(s) con cuotas pendientes, por un total ` +
          `de $${total.toFixed(2)}. El mayor atraso es de ${peor.residente} (Unidad ${peor.unidad}) con ${peor.diasAtraso} días.`,
        source: FUENTE, needsReview: false,
      };
    } catch {
      return { answer: "No pude generar el resumen de morosidad porque el módulo financiero no respondió a tiempo.", source: null, needsReview: true };
    }
  }

  async _handleConsultaReservas(buildingId, rawMessage) {
    const FUENTE = "Base de datos: módulo de reservas";
    try {
      const area = extractArea(rawMessage);
      const reservas = area
        ? await withTimeout(this.reservasService.findByArea(buildingId, area), DATA_TIMEOUT_MS, "el módulo de reservas")
        : await withTimeout(this.reservasService.getAll(buildingId), DATA_TIMEOUT_MS, "el módulo de reservas");

      const activas = reservas.filter((r) => r.estado === "confirmada");
      if (activas.length === 0) {
        return {
          answer: `No hay datos disponibles: no encontré reservas confirmadas${area ? ` para "${area}"` : ""}.`,
          source: FUENTE, needsReview: false,
        };
      }
      const lines = activas.slice(0, 8).map((r) => `• ${r.area} — ${r.fecha} de ${r.horaInicio} a ${r.horaFin} (reservado por ${r.residente})`);
      return { answer: `Reservas confirmadas${area ? ` en "${area}"` : ""}:\n${lines.join("\n")}`, source: FUENTE, needsReview: false };
    } catch {
      return { answer: "No pude consultar el módulo de reservas en este momento. Intenta nuevamente en unos segundos.", source: null, needsReview: true };
    }
  }

  async _handleResumenReservas(buildingId) {
    const FUENTE = "Base de datos: módulo de reservas";
    try {
      const reservas = await withTimeout(this.reservasService.getAll(buildingId), DATA_TIMEOUT_MS, "el módulo de reservas");
      const activas = reservas.filter((r) => r.estado === "confirmada");
      if (activas.length === 0) {
        return { answer: "No hay datos disponibles: no hay reservas confirmadas registradas.", source: FUENTE, needsReview: false };
      }
      const porArea = {};
      for (const r of activas) porArea[r.area] = (porArea[r.area] || 0) + 1;
      const lines = Object.entries(porArea).map(([area, count]) => `• ${area}: ${count} reserva(s)`);
      return { answer: `Resumen de reservas: ${activas.length} confirmadas en total.\n${lines.join("\n")}`, source: FUENTE, needsReview: false };
    } catch {
      return { answer: "No pude generar el resumen de reservas porque el módulo no respondió a tiempo.", source: null, needsReview: true };
    }
  }

  async _handleConsultaDocumento(buildingId, rawMessage) {
    try {
      const matches = await withTimeout(
        this.chatRepository.searchDocuments(buildingId, rawMessage, 2),
        DATA_TIMEOUT_MS, "el repositorio documental"
      );
      if (matches.length === 0) {
        return {
          answer: "No encontré información suficiente en los documentos disponibles para responder eso. " +
            "¿Quieres que revise otra fuente, como el módulo financiero o de reservas?",
          source: null, needsReview: true,
        };
      }
      const body = matches
        .map((m) => `Según "${m.title}": "${m.snippet}${m.snippet.length >= 220 ? "…" : ""}"`)
        .join("\n\n");
      const sources = [...new Set(matches.map((m) => m.title))].join(", ");
      return { answer: body, source: `Documento(s): ${sources}`, needsReview: false };
    } catch {
      return { answer: "No pude consultar el repositorio documental en este momento. Intenta nuevamente en unos segundos.", source: null, needsReview: true };
    }
  }

  // ── Utilidades internas ──────────────────────────────────────────────────

  _formatDeuda(d) {
    const estado = d.estado === "pendiente" ? `pendiente, ${d.diasAtraso} días de atraso` : "pagado";
    return `• ${d.residente} (Unidad ${d.unidad}): $${Number(d.monto).toFixed(2)} — periodo ${d.periodo} — ${estado}`;
  }

  _extractDiasThreshold(message) {
    const normalized = normalize(message);
    const meses = normalized.match(/mas de\s+(\d+)\s*mes/);
    if (meses) return parseInt(meses[1], 10) * 30;
    const dias = normalized.match(/mas de\s+(\d+)\s*d/);
    if (dias) return parseInt(dias[1], 10);
    return null;
  }

  async _safeGetLastMessage(buildingId, userId) {
    try {
      return await this.chatRepository.getLastMessage(buildingId, userId);
    } catch {
      return null;
    }
  }

  async _respond({ buildingId, userId, question, answer, intent, source, needsReview }) {
    try {
      await this.chatRepository.saveMessage({ buildingId, userId, question, answer, intent, source, needsReview });
    } catch (err) {
      // No bloquear la respuesta al usuario si falla el registro de auditoría.
      console.error("No se pudo registrar el mensaje del chatbot:", err.message);
    }
    return { answer, source, intent, needsReview };
  }
}

module.exports = RAGService;
