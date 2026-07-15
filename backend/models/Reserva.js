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
