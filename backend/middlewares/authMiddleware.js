// middlewares/authMiddleware.js
// Responsabilidad única: validar tokens (SRP)
function createAuthMiddleware(jwtService) {
  return (req, res, next) => {
    try {
      const authHeader = req.headers.authorization;
      const token = jwtService.extractTokenFromHeader(authHeader);

      if (!token) {
        // Si la petición viene de un navegador que acepta HTML, redirigimos al login
        const accept = req.headers.accept || '';
        if (accept.includes('text/html') || accept.includes('application/xhtml+xml')) {
          return res.redirect(302, process.env.FRONTEND_URL || 'http://localhost:3000/login');
        }
        return res.status(401).json({ error: "Token no proporcionado" });
      }

      const decoded = jwtService.verifyToken(token);
      req.user = decoded;
      next();
    } catch (error) {
      const accept = req.headers.accept || '';
      if (accept.includes('text/html') || accept.includes('application/xhtml+xml')) {
        return res.redirect(302, process.env.FRONTEND_URL || 'http://localhost:3000/login');
      }
      res.status(401).json({ error: error.message });
    }
  };
}

module.exports = createAuthMiddleware;
