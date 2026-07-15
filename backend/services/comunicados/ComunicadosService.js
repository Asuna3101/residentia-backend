// services/comunicados/ComunicadosService.js — Módulo 8: Comunicados con IA (OpenAI LLM)
class ComunicadosService {
  constructor() {
    // OpenAI se inicializa con la API key del .env
  }

  async generate(buildingId, { type, context }) {
    // Llamar a OpenAI con un prompt estructurado:
    // tipo de comunicado (morosidad, mantenimiento, aviso general) + contexto del edificio
    return {
      content: "Texto del comunicado generado por IA",
      type,
      buildingId,
      status: "draft",
    };
  }

  async publish(comunicadoId, userId) {
    // Marcar como publicado en tabla `comunicados` y enviar por correo/notificación
    return { comunicadoId, publishedBy: userId, publishedAt: new Date() };
  }

  async getAll(buildingId) {
    return [];
  }
}

module.exports = ComunicadosService;
