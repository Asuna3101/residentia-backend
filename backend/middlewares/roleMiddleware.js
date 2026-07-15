// middlewares/roleMiddleware.js
// Middleware para verificar roles de usuario
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    try {
      const user = req.user;
      if (!user || !user.rol) {
        return res.status(403).json({ error: 'Acceso denegado: rol no encontrado' });
      }

      if (!allowedRoles.includes(user.rol)) {
        return res.status(403).json({ error: 'Acceso denegado: rol insuficiente' });
      }

      next();
    } catch (err) {
      res.status(500).json({ error: 'Error verificando rol' });
    }
  };
}

module.exports = requireRole;
