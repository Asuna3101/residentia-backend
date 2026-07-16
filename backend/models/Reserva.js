// models/Reserva.js — Módulo 6: Reservas de áreas comunes (dato semilla de demo, consultado desde el Chatbot RAG)
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const reserva = sequelize.define("reservas", {
  id: {
    primaryKey: true,
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    allowNull: false,
  },
  buildingId: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  // FK hacia common_areas (Fase 1 del Módulo 6). La columna "area" (string)
  // se conserva intacta: es la que lee el Chatbot RAG (Módulo 7, ADR-RAG-02).
  areaId: {
    type: DataTypes.UUID,
    allowNull: true,
  },
  // Fase 1: texto libre capturado en el formulario (ej. "Apto 305"), no FK
  // hacia units — el frontend no tiene selector contra el maestro de unidades.
  unidadId: {
    type: DataTypes.STRING(150),
    allowNull: true,
  },
  area: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  residente: {
    type: DataTypes.STRING(150),
    allowNull: false,
  },
  fecha: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  horaInicio: {
    type: DataTypes.STRING(5),
    allowNull: false,
  },
  horaFin: {
    type: DataTypes.STRING(5),
    allowNull: false,
  },
  estado: {
    type: DataTypes.ENUM("confirmada", "cancelada"),
    allowNull: false,
    defaultValue: "confirmada",
  },
}, {
  timestamps: false,
  freezeTableName: true,
});

module.exports = reserva;
