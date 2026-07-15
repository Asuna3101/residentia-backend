// models/ChatDocument.js — Módulo 7: Fuentes documentales del chatbot (reglamentos, actas, comunicados)
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const chatDocument = sequelize.define("chat_documents", {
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
  title: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  category: {
    type: DataTypes.ENUM("reglamento", "acta", "comunicado", "otro"),
    allowNull: false,
    defaultValue: "otro",
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  createdAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
}, {
  timestamps: false,
  freezeTableName: true,
});

module.exports = chatDocument;
