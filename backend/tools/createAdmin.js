// tools/createAdmin.js
// Script pequeño para crear el primer super_admin desde la CLI.
// Necesario porque no existe registro público (restricción del módulo de Autenticación):
// toda cuenta subsiguiente se crea por invitación (POST /auth/invite).
require('dotenv').config();
const bcrypt = require('bcrypt');
const Container = require('../utils/container');

async function run() {
  try {
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;
    const nombre = process.env.ADMIN_NAME || 'Admin';
    const apellido = process.env.ADMIN_LASTNAME || '';
    const role = process.env.ADMIN_ROLE || 'super_admin';

    const allowedRoles = ['super_admin', 'admin'];

    if (!allowedRoles.includes(role)) {
      console.error('ADMIN_ROLE inválido. Valores permitidos:', allowedRoles.join(', '));
      process.exit(1);
    }

    if (!email || !password) {
      console.error('Define ADMIN_EMAIL y ADMIN_PASSWORD en .env antes de ejecutar');
      process.exit(1);
    }

    const container = new Container();
    const userRepo = container.getRepositories().userRepository;

    const existing = await userRepo.findByEmail(email);
    if (existing) {
      console.log('Usuario administrador ya existe:', email);
      process.exit(0);
    }

    const salt = await bcrypt.genSalt();
    const hashed = await bcrypt.hash(password, salt);

    const admin = await userRepo.create({
      nombre,
      apellido,
      correo: email,
      password: hashed,
      rol: role
    });

    console.log('Administrador creado:', admin.correo);
    process.exit(0);
  } catch (err) {
    console.error('Error creando admin', err);
    process.exit(1);
  }
}

run();
