// Punto de entrada principal con arquitectura SOLID
// Los secretos locales viven en .env.local (ignorado por Git).
require("dotenv").config({ path: ".env.local" });
require("dotenv").config({ path: ".env" });

const express = require("express");
const cors = require("cors");
const sequelize = require("./config/database");
const Container = require("./utils/container");
const setupRoutes = require("./routes/index");

const app = express();
const PORT = process.env.PORT || 4000;

// Middlewares globales
app.use(
  cors({
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "Origin",
      "X-Requested-With",
      "Accept",
      "Access-Control-Allow-Headers",
      "Access-Control-Allow-Origin",
      "Access-Control-Allow-Methods",
      "Access-Control-Allow-Credentials",
      "Access-Control-Allow-Private-Network",
      "jwt-token",
      "resettoken",
      "x-building-id",
    ],
  })
);
app.use(express.json());

// Inyección de dependencias centralizada (DIP)
const container = new Container();
const middlewares = container.getMiddlewares();

// Configurar rutas de la aplicación (OCP)
setupRoutes(app, container.getControllers(), middlewares);

// Manejador de errores global (SRP)
app.use(middlewares.errorHandler);

// Ruta de salud para verificar que el servidor está activo
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    service: "ResidentIA API",
    timestamp: new Date().toISOString(),
  });
});

// Iniciar servidor
async function startServer() {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });
    console.log("✓ Conexión exitosa a la BD");
    console.log(`✓ Servidor ResidentIA corriendo en puerto ${PORT}`);
    console.log(`✓ Rutas disponibles:`);
    console.log(`  - POST   /auth/login`);
    console.log(`  - POST   /auth/register`);
    console.log(`  - GET    /auth/profile (requiere token)`);
    console.log(`✓ Health check: http://localhost:${PORT}/health`);
    app.listen(PORT);
  } catch (error) {
    console.error("✗ Error al conectar a la BD:", error);
    process.exit(1);
  }
}

startServer();
