// repositories/ChatRepository.js — Módulo 7: Historial de conversación y repositorio documental del chatbot
const BaseRepository = require("./BaseRepository");
const { tokenize } = require("../utils/textNormalize");

const SNIPPET_RADIUS = 220;

// Palabras genéricas del dominio (o del propio intent classifier) que aparecen en casi
// cualquier consulta/título de documento y no aportan señal real de relevancia — sin
// filtrarlas, preguntar "¿qué dice el reglamento sobre X?" siempre matchearía el título
// "Reglamento..." aunque X no esté en el documento.
const STOPWORDS = new Set([
  "reglamento", "documento", "acta", "actas", "comunicado", "articulo", "dice",
  "sobre", "para", "esta", "este", "estos", "estas", "con", "del", "los", "las",
  "una", "unos", "unas", "que", "quien", "cual", "cuales", "informacion", "sobre",
]);

class ChatRepository extends BaseRepository {
  constructor(chatMessageModel, chatDocumentModel) {
    super(chatMessageModel);
    this.documentModel = chatDocumentModel;
  }

  // ── Conversaciones (RF11 — auditoría) ────────────────────────────────────
  async saveMessage({ buildingId, userId, question, answer, intent, source, needsReview }) {
    return this.model.create({ buildingId, userId, question, answer, intent, source, needsReview: !!needsReview });
  }

  async getHistory(buildingId, userId, limit = 50) {
    return this.model.findAll({
      where: { buildingId, userId },
      order: [["createdAt", "ASC"]],
      limit,
    });
  }

  async getLastMessage(buildingId, userId) {
    return this.model.findOne({
      where: { buildingId, userId },
      order: [["createdAt", "DESC"]],
    });
  }

  // ── Documentos (RF03/RF04/RF05/ADR-RAG-06) ───────────────────────────────
  async addDocument({ buildingId, title, category, content }) {
    return this.documentModel.create({ buildingId, title, category, content });
  }

  async listDocuments(buildingId) {
    return this.documentModel.findAll({
      where: { buildingId },
      order: [["createdAt", "DESC"]],
    });
  }

  // Búsqueda por coincidencia de palabras clave (sin embeddings): puntúa cada
  // párrafo por cuántos términos de la consulta contiene y devuelve los mejores.
  async searchDocuments(buildingId, queryText, topN = 2) {
    const queryTokens = new Set(
      tokenize(queryText).filter((t) => t.length > 2 && !STOPWORDS.has(t))
    );
    if (queryTokens.size === 0) return [];

    const documents = await this.listDocuments(buildingId);
    const matches = [];

    for (const doc of documents) {
      const paragraphs = doc.content.split(/\n{2,}|\n(?=[A-ZÁÉÍÓÚÑ])/).filter((p) => p.trim().length > 0);
      for (const paragraph of paragraphs) {
        const paragraphTokens = tokenize(paragraph);
        let score = 0;
        for (const token of paragraphTokens) if (queryTokens.has(token)) score++;
        if (score > 0) {
          matches.push({
            documentId: doc.id,
            title: doc.title,
            category: doc.category,
            snippet: paragraph.trim().slice(0, SNIPPET_RADIUS),
            score,
          });
        }
      }
    }

    return matches.sort((a, b) => b.score - a.score).slice(0, topN);
  }
}

module.exports = ChatRepository;
