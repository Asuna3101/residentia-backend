// routes/chatbot.routes.js — Módulo 7: Chatbot RAG
const express = require("express");

function setupChatbotRoutes(chatbotController, authMiddleware) {
  const router = express.Router();

  // Enviar mensaje al chatbot (LangChain + OpenAI embeddings)
  router.post("/message", authMiddleware, (req, res, next) => chatbotController.sendMessage(req, res, next));

  // Subir documentos para el contexto RAG
  router.post("/documents", authMiddleware, (req, res, next) => chatbotController.uploadDocuments(req, res, next));

  // Historial de conversación
  router.get("/history", authMiddleware, (req, res, next) => chatbotController.getHistory(req, res, next));

  return router;
}

module.exports = setupChatbotRoutes;
