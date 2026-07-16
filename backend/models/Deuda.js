// models/Deuda.js — Módulo 5: Deudas de residentes (dato semilla de demo, consultado desde el Chatbot RAG)
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const deuda = sequelize.define("deudas", {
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
  residente: {
    type: DataTypes.STRING(150),
    allowNull: false,
  },
  residenteEmail: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  unidad: {
    type: DataTypes.STRING(50),
    allowNull: false,
  },
  monto: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  periodo: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  diasAtraso: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
  },
  estado: {
    type: DataTypes.ENUM("pendiente", "pagado"),
    allowNull: false,
    defaultValue: "pendiente",
  },
  fechaPago: {
    type: DataTypes.DATE,
    allowNull: true,
  },
}, {
  timestamps: false,
  freezeTableName: true,
});

module.exports = deuda;
