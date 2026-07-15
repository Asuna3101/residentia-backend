// models/ChatMessage.js — Módulo 7: Historial y auditoría de conversaciones del chatbot
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const chatMessage = sequelize.define("chat_messages", {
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
  userId: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  question: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  answer: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  intent: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  source: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  needsReview: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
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

module.exports = chatMessage;
