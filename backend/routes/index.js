// routes/index.js — Registro centralizado de rutas por módulo
const setupAuthRoutes        = require("./auth.routes");
const setupBuildingsRoutes   = require("./buildings.routes");
const setupDashboardRoutes   = require("./dashboard.routes");
const setupFinancialRoutes   = require("./financial.routes");
const setupDelinquencyRoutes = require("./delinquency.routes");
const setupAreasRoutes       = require("./areas.routes");
const setupChatbotRoutes     = require("./chatbot.routes");
const setupComunicadosRoutes = require("./comunicados.routes");
const setupDevCircuitBreakerRoutes = require("./devCircuitBreaker.routes");
const setupDevTestHelpersRoutes = require("./devTestHelpers.routes");

function setupRoutes(app, controllers, middlewares) {
  const { authMiddleware, requireRole } = middlewares;

  // Módulo 1 — Autenticación
  app.use("/auth", setupAuthRoutes(controllers.authController, authMiddleware, requireRole));

  // Módulo 2 — Mis Edificios
  app.use("/buildings", setupBuildingsRoutes(controllers.buildingController, authMiddleware, requireRole));

  // Módulo 3 — Dashboard
  app.use("/dashboard", setupDashboardRoutes(controllers.dashboardController, authMiddleware));

  // Módulo 4 — Financiero
  app.use("/financial", setupFinancialRoutes(controllers.financialController, authMiddleware));

  // Módulo 5 — Morosidad
  app.use("/delinquency", setupDelinquencyRoutes(controllers.delinquencyController, authMiddleware));

  // Módulo 6 — Áreas Comunes y Reservas
  app.use("/areas", setupAreasRoutes(controllers.areasController, authMiddleware));

  // Módulo 7 — Chatbot RAG
  app.use("/chatbot", setupChatbotRoutes(controllers.chatbotController, authMiddleware));

  // Módulo 8 — Comunicados con IA
  app.use("/comunicados", setupComunicadosRoutes(controllers.comunicadosController, authMiddleware));

  // Demo del Circuit Breaker (0.8.6) — solo fuera de producción
  if (process.env.NODE_ENV !== "production") {
    app.use("/dev/email-provider", setupDevCircuitBreakerRoutes());
    app.use("/dev/test-helpers", setupDevTestHelpersRoutes());
  }

  // Manejador de errores global
  app.use(middlewares.errorHandler);
}

module.exports = setupRoutes;
