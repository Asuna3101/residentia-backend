// controllers/chatbot/ChatbotController.js — Módulo 7: Chatbot RAG
class ChatbotController {
  constructor(ragService) {
    this.ragService = ragService;
  }

  async sendMessage(req, res, next) {
    try {
      const { message } = req.body;
      const buildingId = req.headers["x-building-id"];
      const response = await this.ragService.chat(message, buildingId, req.user.id);
      res.status(200).json({ response });
    } catch (error) { next(error); }
  }

  async uploadDocuments(req, res, next) {
    try {
      const buildingId = req.headers["x-building-id"];
      const result = await this.ragService.indexDocuments(req.files, buildingId);
      res.status(200).json(result);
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
