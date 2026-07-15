// services/auth/JWTService.js
// Responsabilidad única: generar y verificar tokens (SRP)
const jwt = require("jsonwebtoken");

class JWTService {
  constructor(secretKey, refreshKey, expiresIn = "20h") {
    this.secretKey = secretKey;
    this.refreshKey = refreshKey;
    this.expiresIn = expiresIn;
  }

  generateToken(payload) {
    return jwt.sign(payload, this.secretKey, {
      expiresIn: this.expiresIn,
    });
  }

  generateRefreshToken(payload) {
    return jwt.sign(payload, this.refreshKey, {
      expiresIn: this.expiresIn,
    });
  }

  verifyToken(token) {
    try {
      return jwt.verify(token, this.secretKey);
    } catch (error) {
      throw new Error("Token inválido o expirado");
    }
  }

  verifyRefreshToken(token) {
    try {
      return jwt.verify(token, this.refreshKey);
    } catch (error) {
      throw new Error("Refresh token inválido");
    }
  }

  extractTokenFromHeader(authHeader) {
    if (!authHeader) return null;
    const parts = authHeader.split(" ");
    return parts.length === 2 ? parts[1] : null;
  }
}

module.exports = JWTService;
