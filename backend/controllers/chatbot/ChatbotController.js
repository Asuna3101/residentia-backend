// controllers/chatbot/ChatbotController.js — Módulo 7: Chatbot RAG
class ChatbotController {
  constructor(ragService) {
    this.ragService = ragService;
  }

  async sendMessage(req, res, next) {
    try {
      const { message } = req.body;
      const buildingId = req.headers["x-building-id"];
      const result = await this.ragService.chat(message, buildingId, req.user.id);
      res.status(200).json({
        response: result.answer,
        source: result.source,
        intent: result.intent,
        needsReview: result.needsReview,
      });
    } catch (error) { next(error); }
  }

  async addDocument(req, res, next) {
    try {
      const buildingId = req.headers["x-building-id"];
      const result = await this.ragService.indexDocuments(req.body, buildingId);
      res.status(201).json(result);
    } catch (error) { next(error); }
  }

  async listDocuments(req, res, next) {
    try {
      const buildingId = req.headers["x-building-id"];
      const documents = await this.ragService.listDocuments(buildingId);
      res.status(200).json({ documents });
    } catch (error) { next(error); }
  }

  async getHistory(req, res, next) {
    try {
      const history = await this.ragService.getHistory(req.user.id, req.headers["x-building-id"]);
      res.status(200).json({ history });
    } catch (error) { next(error); }
  }
}

module.exports = ChatbotController;
