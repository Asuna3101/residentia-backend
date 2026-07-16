// middlewares/authMiddleware.js
// Responsabilidad única: validar la sesión (SRP)
// ADR-AUT-06 / RES-17: el JWT viaja en cookie HttpOnly, nunca en header ni localStorage.
function createAuthMiddleware(jwtService) {
  return (req, res, next) => {
    try {
      const token = req.cookies?.token;

      if (!token) {
        const accept = req.headers.accept || '';
        if (accept.includes('text/html') || accept.includes('application/xhtml+xml')) {
          return res.redirect(302, process.env.FRONTEND_URL || 'http://localhost:3000/login');
        }
        return res.status(401).json({ error: "No autenticado" });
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
