// tools/addRoleEnumValues.js
// Añade valores al tipo ENUM de la columna `rol` si faltan (Postgres).
// Útil para entornos donde el ENUM ya existe y queremos añadir nuevos valores.
const sequelize = require('../config/database');

const valuesToEnsure = [
  'super_admin',
  'administrador_edificio',
  'propietario',
  'residente',
];

async function run() {
  try {
    await sequelize.authenticate();
    console.log('Conexión BD OK — verificando valores ENUM para `rol`');

    // Determinar el nombre real del tipo ENUM generado por Sequelize
    // Normalmente es: enum_<table>_<column>
    const enumTypeName = 'enum_usuarios_rol';

    for (const val of valuesToEnsure) {
      try {
        const sql = `ALTER TYPE "${enumTypeName}" ADD VALUE IF NOT EXISTS '${val}';`;
        // NOTA: algunas versiones de Postgres no aceptan IF NOT EXISTS; en tal caso
        // la ejecución lanzará y la capturamos.
        await sequelize.query(sql);
        console.log('Asegurado valor ENUM:', val);
      } catch (err) {
        // Si falla por existencia, lo ignoramos; para otros errores lo mostramos.
        const msg = String(err.message || err);
        if (msg.includes('already exists') || msg.includes('duplicate key')) {
          console.log('Valor ya existente, ignorando:', val);
        } else {
          console.warn('No se pudo añadir valor ENUM (puede que la versión PG no soporte IF NOT EXISTS). Intentando método seguro.');
          // Método seguro: comprobar existencia usando pg_catalog
          const checkSql = `SELECT 1 FROM pg_enum e JOIN pg_type t ON e.enumtypid = t.oid WHERE t.typname = '${enumTypeName}' AND e.enumlabel = '${val}';`;
          const [results] = await sequelize.query(checkSql);
          if (results && results.length === 0) {
            // intentar añadir sin IF NOT EXISTS
            try {
              await sequelize.query(`ALTER TYPE "${enumTypeName}" ADD VALUE '${val}';`);
              console.log('Añadido valor ENUM:', val);
            } catch (err2) {
              console.error('Error añadiendo valor ENUM', val, err2.message || err2);
            }
          } else {
            console.log('Valor ya presente (verificado por pg_catalog):', val);
          }
        }
      }
    }

    console.log('Verificación de ENUM completada.');
    process.exit(0);
  } catch (err) {
    console.error('Error conectando o procesando ENUM:', err.message || err);
    process.exit(1);
  }
}

run();
