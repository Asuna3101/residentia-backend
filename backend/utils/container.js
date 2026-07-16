// utils/container.js — Inyección de dependencias centralizada (DIP)
require("dotenv").config();

// Infraestructura
const redis                   = require("../db/redis");
const emailClient              = require("../services/email/emailClient");

// Modelos — Módulo 7: Chatbot RAG (y datos semilla de Morosidad/Reservas que consume)
const ChatMessageModel        = require("../models/ChatMessage");
const ChatDocumentModel       = require("../models/ChatDocument");
const DeudaModel              = require("../models/Deuda");
const ReservaModel            = require("../models/Reserva");

// Repositories
const UserRepository              = require("../repositories/UserRepository");
const BuildingRepository          = require("../repositories/BuildingRepository");
const InvitationRepository        = require("../repositories/InvitationRepository");
const BuildingAssignmentRepository = require("../repositories/BuildingAssignmentRepository");
const UnitRepository              = require("../repositories/UnitRepository");
const AuditLogRepository          = require("../repositories/AuditLogRepository");
const ChatRepository          = require("../repositories/ChatRepository");
const DeudaRepository         = require("../repositories/DeudaRepository");
const ReservaRepository       = require("../repositories/ReservaRepository");
const ConsumosRepository      = require("../repositories/financial/ConsumosRepository");
const MantenimientosRepository = require("../repositories/financial/MantenimientosRepository");

// Services — Módulo 1: Autenticación
const JWTService              = require("../services/auth/JWTService");
const AuthService             = require("../services/auth/AuthService");
const InvitationService       = require("../services/auth/InvitationService");

// Services — Módulo 2: Mis Edificios
const BuildingService         = require("../services/buildings/BuildingService");
const ImportService           = require("../services/buildings/ImportService");

// Services — Módulo 3: Dashboard
const DashboardService        = require("../services/dashboard/DashboardService");

// Services — Módulo 4: Financiero
const RecibosService          = require("../services/financial/RecibosService");
const FondoService            = require("../services/financial/FondoService");
const ConsumosService         = require("../services/financial/ConsumosService");
const MantenimientosService   = require("../services/financial/MantenimientosService");

// Services — Módulo 5: Morosidad
const DelinquencyService      = require("../services/delinquency/DelinquencyService");

// Services — Módulo 6: Áreas Comunes y Reservas
const EspaciosService         = require("../services/areas/EspaciosService");
const DisponibilidadService   = require("../services/areas/DisponibilidadService");
const ReservasService         = require("../services/areas/ReservasService");

// Services — Módulo 7: Chatbot RAG
const RAGService              = require("../services/chatbot/RAGService");

// Services — Módulo 8: Comunicados con IA
const ComunicadosService      = require("../services/comunicados/ComunicadosService");

// Controllers
const AuthController          = require("../controllers/auth/AuthController");
const BuildingController      = require("../controllers/buildings/BuildingController");
const DashboardController     = require("../controllers/dashboard/DashboardController");
const FinancialController     = require("../controllers/financial/FinancialController");
const DelinquencyController   = require("../controllers/delinquency/DelinquencyController");
const AreasController         = require("../controllers/areas/AreasController");
const ChatbotController       = require("../controllers/chatbot/ChatbotController");
const ComunicadosController   = require("../controllers/comunicados/ComunicadosController");

// Middlewares
const createAuthMiddleware    = require("../middlewares/authMiddleware");
const requireRole              = require("../middlewares/roleMiddleware");
const errorHandler            = require("../middlewares/errorHandler");

class Container {
  constructor() {
    this.services    = {};
    this.controllers = {};
    this.middlewares = {};
    this.repositories = {};
    this._init();
  }

  _init() {
    // ── Repositories ─────────────────────────────────────────────────────────
    const userRepository              = new UserRepository();
    const buildingRepository          = new BuildingRepository();
    const invitationRepository        = new InvitationRepository();
    const buildingAssignmentRepository = new BuildingAssignmentRepository();
    const unitRepository              = new UnitRepository();
    const auditLogRepository          = new AuditLogRepository();
    const chatRepository     = new ChatRepository(ChatMessageModel, ChatDocumentModel);
    const deudaRepository    = new DeudaRepository(DeudaModel);
    const reservaRepository  = new ReservaRepository(ReservaModel);
    const consumosRepository       = new ConsumosRepository();
    const mantenimientosRepository = new MantenimientosRepository();

    this.repositories = {
      userRepository, buildingRepository, invitationRepository, buildingAssignmentRepository,
      unitRepository, auditLogRepository, chatRepository, deudaRepository, reservaRepository,
      consumosRepository, mantenimientosRepository,
    };

    // ── Services ─────────────────────────────────────────────────────────────
    const jwtService = new JWTService(
      process.env.SECRET_KEY     || "residentia-secret",
      process.env.REFRESH_TOKEN  || "residentia-refresh"
    );

    // Módulo 1
    const authService       = new AuthService(userRepository, jwtService, auditLogRepository, emailClient);
    const invitationService = new InvitationService(userRepository, invitationRepository, emailClient);

    // Módulo 2
    const buildingService   = new BuildingService(buildingRepository, auditLogRepository, unitRepository);
    const importService     = new ImportService(unitRepository);

    // Módulo 3 (usa Redis para caché)
    const dashboardService  = new DashboardService(buildingRepository, redis);

    // Módulo 4
    const recibosService        = new RecibosService(buildingRepository);
    const fondoService          = new FondoService(buildingRepository);
    const consumosService       = new ConsumosService(consumosRepository);
    const mantenimientosService = new MantenimientosService(mantenimientosRepository);

    // Módulo 5 — Gestión de Morosidad (repositorio propio `deudas`, ADR-MOR-03).
    // emailClient se reutiliza para recordatorios (RF06 / ADR-MOR-05), mismo Circuit Breaker que Auth.
    const delinquencyService = new DelinquencyService(deudaRepository, emailClient);

    // Módulo 6 (ReservasService usa Redis para lock distribuido; getAll respaldado por datos semilla)
    const espaciosService      = new EspaciosService(buildingRepository);
    const disponibilidadService = new DisponibilidadService(buildingRepository);
    const reservasService      = new ReservasService(reservaRepository, redis);

    // Módulo 7 — motor RAG local (sin LLM externo), historial persistido en Postgres
    const ragService = new RAGService(chatRepository, delinquencyService, reservasService);

    // Módulo 8
    const comunicadosService = new ComunicadosService();

    this.services = {
      jwtService, authService, invitationService,
      buildingService, importService,
      dashboardService,
      recibosService, fondoService, consumosService, mantenimientosService,
      delinquencyService,
      espaciosService, disponibilidadService, reservasService,
      ragService,
      comunicadosService,
    };

    // ── Controllers ──────────────────────────────────────────────────────────
    this.controllers = {
      authController:        new AuthController(authService, invitationService),
      buildingController:    new BuildingController(buildingService, importService),
      dashboardController:   new DashboardController(dashboardService),
      financialController:   new FinancialController(recibosService, fondoService, consumosService, mantenimientosService),
      delinquencyController: new DelinquencyController(delinquencyService),
      areasController:       new AreasController(espaciosService, disponibilidadService, reservasService),
      chatbotController:     new ChatbotController(ragService),
      comunicadosController: new ComunicadosController(comunicadosService),
    };

    // ── Middlewares ───────────────────────────────────────────────────────────
    this.middlewares = {
      authMiddleware: createAuthMiddleware(jwtService),
      requireRole,
      errorHandler,
    };
  }

  getServices()     { return this.services; }
  getControllers()  { return this.controllers; }
  getMiddlewares()  { return this.middlewares; }
  getRepositories() { return this.repositories; }
}

module.exports = Container;
