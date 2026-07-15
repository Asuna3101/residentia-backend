// tools/convertRolToEnum.js
// Convierte columna `rol` (VARCHAR) a un tipo ENUM seguro en Postgres.
const sequelize = require('../config/database');

const enumName = 'enum_usuarios_rol';
const enumValues = [
  'super_admin',
  'administrador_edificio',
  'propietario',
  'residente',
];

async function run() {
  try {
    await sequelize.authenticate();
    console.log('Conectado a la BD — convirtiendo `rol` a ENUM...');

    // 1) Quitar default (si existe)
    await sequelize.query(`ALTER TABLE "usuarios" ALTER COLUMN "rol" DROP DEFAULT;`).catch(()=>{});

    // 2) Crear tipo ENUM si no existe
    const createEnumSql = `DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = '${enumName}') THEN CREATE TYPE public."${enumName}" AS ENUM(${enumValues.map(v=>`'${v}'`).join(', ')}); END IF; END$$;`;
    await sequelize.query(createEnumSql);

    // 3) Alter column type using text cast — esto convertirá los valores existentes que coincidan
    const alterSql = `ALTER TABLE "usuarios" ALTER COLUMN "rol" TYPE public."${enumName}" USING (rol::text::public."${enumName}");`;
    await sequelize.query(alterSql);

    // 4) Fijar default y not null
    await sequelize.query(`ALTER TABLE "usuarios" ALTER COLUMN "rol" SET DEFAULT 'residente';`).catch(()=>{});
    await sequelize.query(`ALTER TABLE "usuarios" ALTER COLUMN "rol" SET NOT NULL;`).catch(()=>{});

    console.log('Conversión completada correctamente.');
    process.exit(0);
  } catch (err) {
    console.error('Error durante la conversión a ENUM:', err.message || err);
    process.exit(1);
  }
}

run();
