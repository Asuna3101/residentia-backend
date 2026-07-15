// routes/chatbot.routes.js — Módulo 7: Chatbot RAG
const express = require("express");

function setupChatbotRoutes(chatbotController, authMiddleware) {
  const router = express.Router();

  // Enviar mensaje al chatbot (motor RAG local)
  router.post("/message", authMiddleware, (req, res, next) => chatbotController.sendMessage(req, res, next));

  // Agregar una fuente documental para el contexto RAG (título, categoría, contenido)
  router.post("/documents", authMiddleware, (req, res, next) => chatbotController.addDocument(req, res, next));

  // Listar fuentes documentales configuradas
  router.get("/documents", authMiddleware, (req, res, next) => chatbotController.listDocuments(req, res, next));

  // Historial de conversación
  router.get("/history", authMiddleware, (req, res, next) => chatbotController.getHistory(req, res, next));

  return router;
}

module.exports = setupChatbotRoutes;
