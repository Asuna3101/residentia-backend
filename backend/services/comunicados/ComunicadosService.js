// services/comunicados/ComunicadosService.js — Módulo 8: Comunicados con IA (OpenAI LLM)
class ComunicadosService {
  constructor() {
    this.comunicados = [];
    this.apiKey = process.env.GEMINI_API_KEY;
    this.model = process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";
  }

  async generate(buildingId, { type, context, tone = "formal" }) {
    if (!this.apiKey) {
      const error = new Error("Gemini no está configurado. Define GEMINI_API_KEY en el entorno del backend.");
      error.statusCode = 503;
      throw error;
    }

    if (!context?.trim()) {
      const error = new Error("El contexto del comunicado es obligatorio.");
      error.statusCode = 400;
      throw error;
    }

    const prompt = [
      "Eres el asistente de comunicaciones de ResidentIA, una plataforma de administración de edificios.",
      "Redacta un comunicado en español claro, profesional y listo para revisión humana.",
      `Tipo: ${type || "aviso_general"}.`,
      `Tono: ${tone}.`,
      `Información proporcionada por el administrador: ${context.trim()}`,
      "No inventes fechas, horarios, nombres ni hechos.",
      "Incluye un saludo, el mensaje principal y un cierre de la Administración de ResidentIA.",
      "Devuelve únicamente el comunicado final, sin explicaciones, títulos Markdown ni comillas.",
    ].join("\n");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    let response;
    try {
      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": this.apiKey,
          },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.4,
              maxOutputTokens: 700,
            },
          }),
          signal: controller.signal,
        }
      );
    } catch (cause) {
      const error = new Error(
        cause.name === "AbortError"
          ? "Gemini tardó demasiado en responder. Intenta nuevamente."
          : "No se pudo conectar con Gemini."
      );
      error.statusCode = 502;
      error.cause = cause;
      throw error;
    } finally {
      clearTimeout(timeout);
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data?.error?.message || "Gemini rechazó la solicitud.");
      error.statusCode = response.status === 429 ? 429 : 502;
      throw error;
    }

    const content = data?.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim();
    if (!content) {
      const error = new Error("Gemini no devolvió contenido para el comunicado.");
      error.statusCode = 502;
      throw error;
    }

    const comunicado = {
      id: `com-${Date.now()}`,
      content,
      type,
      tone,
      buildingId,
      status: "draft",
      provider: "gemini",
      model: this.model,
      createdAt: new Date().toISOString(),
    };
    this.comunicados.unshift(comunicado);
    return comunicado;
  }

  async publish(comunicadoId, userId, content) {
    const comunicado = this.comunicados.find((item) => item.id === comunicadoId);
    if (!comunicado) {
      const error = new Error("Comunicado no encontrado");
      error.statusCode = 404;
      throw error;
    }
    comunicado.content = content?.trim() || comunicado.content;
    comunicado.status = "published";
    comunicado.publishedBy = userId;
    comunicado.publishedAt = new Date().toISOString();
    return { comunicado };
  }

  async getAll(buildingId) {
    return this.comunicados.filter((item) => item.buildingId === buildingId);
  }
}

module.exports = ComunicadosService;
