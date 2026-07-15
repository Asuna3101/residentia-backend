// tools/addRolColumn.js
// Añade la columna `rol` a la tabla `usuarios` como VARCHAR(50) con valor por defecto
// si aún no existe. Útil para sincronizar esquemas en entornos donde ALTER/ENUM
// puede ser más intrusivo.
const sequelize = require('../config/database');

async function run() {
  try {
    await sequelize.authenticate();
    console.log('Conectado a la DB — comprobando columna `rol` en usuarios');

    const checkSql = `SELECT column_name FROM information_schema.columns WHERE table_name='usuarios' AND column_name='rol';`;
    const [rows] = await sequelize.query(checkSql);
    if (rows && rows.length > 0) {
      console.log('La columna `rol` ya existe. Nada que hacer.');
      process.exit(0);
    }

    const alterSql = `ALTER TABLE "usuarios" ADD COLUMN rol VARCHAR(50) NOT NULL DEFAULT 'residente';`;
    await sequelize.query(alterSql);
    console.log('Columna `rol` añadida correctamente como VARCHAR(50) con defecto `residente`.');
    process.exit(0);
  } catch (err) {
    console.error('Error asegurando columna `rol`:', err.message || err);
    process.exit(1);
  }
}

run();
