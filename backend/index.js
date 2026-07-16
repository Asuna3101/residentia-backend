// Punto de entrada principal con arquitectura SOLID
// Los secretos locales viven en .env.local (ignorado por Git).
require("dotenv").config({ path: ".env.local" });
require("dotenv").config({ path: ".env" });

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const sequelize = require("./config/database");
const pool = require("./db/pool");
const Container = require("./utils/container");
const setupRoutes = require("./routes/index");
const { ensureReservasConstraints } = require("./db/postSyncConstraints");

const app = express();
const PORT = process.env.PORT || 4000;

// Middlewares globales
// ADR-AUT-06: el JWT viaja en cookie HttpOnly, por eso CORS necesita origin explícito + credentials.
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Origin",
      "X-Requested-With",
      "Accept",
      "x-building-id",
    ],
  })
);
app.use(express.json());
app.use(cookieParser());

// Inyección de dependencias centralizada (DIP)
const container = new Container();
const middlewares = container.getMiddlewares();

// Configurar rutas de la aplicación (OCP)
setupRoutes(app, container.getControllers(), middlewares);

// Manejador de errores global (SRP)
app.use(middlewares.errorHandler);

// Ruta de salud — TACT-01 (Disponibilidad): verifica la conexión real a PostgreSQL,
// no solo que el proceso Express esté vivo.
app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.status(200).json({
      status: "OK",
      service: "ResidentIA API",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(503).json({
      status: "ERROR",
      service: "ResidentIA API",
      database: "disconnected",
      timestamp: new Date().toISOString(),
    });
  }
});

// Iniciar servidor
async function startServer() {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });
    await ensureReservasConstraints();
    console.log("✓ Conexión exitosa a la BD");
    console.log(`✓ Servidor ResidentIA corriendo en puerto ${PORT}`);
    console.log(`✓ Rutas disponibles:`);
    console.log(`  - POST   /auth/login`);
    console.log(`  - POST   /auth/logout`);
    console.log(`  - POST   /auth/invite (super_admin)`);
    console.log(`  - GET    /auth/invitation?token=`);
    console.log(`  - POST   /auth/accept-invite`);
    console.log(`  - POST   /auth/forgot-password`);
    console.log(`  - POST   /auth/reset-password`);
    console.log(`  - GET    /auth/profile (requiere sesión)`);
    console.log(`✓ Health check: http://localhost:${PORT}/health`);
    app.listen(PORT);
  } catch (error) {
    console.error("✗ Error al conectar a la BD:", error);
    process.exit(1);
  }
}

startServer();
