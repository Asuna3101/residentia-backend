// utils/textNormalize.js — Normalización de texto compartida (Chatbot RAG)
// Usado por el clasificador de intenciones y la búsqueda de documentos para
// comparar palabras sin depender de tildes/mayúsculas/puntuación.

function normalize(text) {
  return (text || "")
    .toString()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // quita tildes/diacríticos (combining marks tras NFD)
    .toLowerCase()
    .replace(/[^a-z0-9ñ\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(text) {
  return normalize(text).split(" ").filter(Boolean);
}

module.exports = { normalize, tokenize };
