// services/email/devEmailProvider.js — Transporte por defecto (sin proveedor externo)
// Loguea el enlace en consola. Reemplazable por SendGrid/Resend/SMTP vía EMAIL_PROVIDER.
async function send({ to, subject, html, text }) {
  console.log("──────── ✉️  Correo (modo dev) ────────");
  console.log("Para:    ", to);
  console.log("Asunto:  ", subject);
  console.log(text || html);
  console.log("────────────────────────────────────────");
  return { accepted: [to] };
}

module.exports = { send };
