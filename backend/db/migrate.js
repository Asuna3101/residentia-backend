// db/migrate.js — Runner simple de migraciones SQL (sin ORM, ADR-AUT-04)
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const pool = require("./pool");

const MIGRATIONS_DIR = path.join(__dirname, "migrations");

async function ensureMigrationsTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename    VARCHAR(255) PRIMARY KEY,
      applied_at  TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
}

async function run() {
  const client = await pool.connect();
  try {
    await ensureMigrationsTable(client);

    const applied = await client.query("SELECT filename FROM schema_migrations");
    const appliedSet = new Set(applied.rows.map((r) => r.filename));

    const files = fs
      .readdirSync(MIGRATIONS_DIR)
      .filter((f) => f.endsWith(".sql"))
      .sort();

    for (const file of files) {
      if (appliedSet.has(file)) {
        console.log(`↷ ${file} ya aplicada`);
        continue;
      }

      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");
      console.log(`→ Aplicando ${file}...`);

      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (filename) VALUES ($1)", [file]);
        await client.query("COMMIT");
        console.log(`✓ ${file} aplicada`);
      } catch (err) {
        await client.query("ROLLBACK");
        throw new Error(`Error aplicando ${file}: ${err.message}`);
      }
    }

    console.log("✓ Migraciones al día");
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch((err) => {
  console.error("✗ Falló la migración:", err.message);
  process.exit(1);
});
