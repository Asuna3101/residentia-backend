// routes/devTestHelpers.routes.js — Apoyo para E2E (Tema Individual 2: Pruebas de Fluctuación, §6.4/§8)
// Los tests E2E no deben depender del proveedor de email real para leer el token de
// invitación (ese es exactamente el tipo de dependencia externa que introduce fluctuación).
// Este endpoint expone el token directamente desde el repositorio. No se registra en producción.
const express = require("express");
const InvitationRepository = require("../repositories/InvitationRepository");

const invitationRepository = new InvitationRepository();

function setupDevTestHelpersRoutes() {
  const router = express.Router();

  router.get("/invitations/latest", async (req, res, next) => {
    try {
      const { correo } = req.query;
      if (!correo) return res.status(400).json({ error: "correo es requerido" });

      const invitation = await invitationRepository.findPendingByEmail(correo);
      if (!invitation) return res.status(404).json({ error: "No hay invitación pendiente para ese correo" });

      res.status(200).json({ token: invitation.token, correo: invitation.correo, rol: invitation.rol });
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = setupDevTestHelpersRoutes;
