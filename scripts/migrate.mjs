#!/usr/bin/env node
/**
 * Apply the SQL files in db/migrations in filename order.
 *
 * Each migration runs in its own transaction and is recorded in
 * public.schema_migrations. Re-running the command is safe: applied files are
 * skipped, and a file whose checksum changed after being applied is reported
 * as an error instead of being silently re-run.
 *
 * Usage:
 *   npm run db:migrate
 *   DATABASE_URL=postgresql://... npm run db:migrate -- --help
 */

import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "pg";

loadEnvFile(".env.local");
loadEnvFile(".env");

const args = new Set(process.argv.slice(2).filter((arg) => arg.startsWith("-")));

if (args.has("--help") || args.has("-h")) {
  printUsage();
  process.exit(0);
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error(
    "Missing DATABASE_URL.\n" +
      "Add the Neon pooled connection string to .env.local (see .env.example) and run this script again.",
  );
  process.exit(1);
}

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const migrationsDirectory = resolve(scriptDirectory, "..", "db", "migrations");

if (!existsSync(migrationsDirectory)) {
  console.error(`Migrations directory not found: ${migrationsDirectory}`);
  process.exit(1);
}

const files = readdirSync(migrationsDirectory)
  .filter((name) => name.endsWith(".sql"))
  .sort();

if (files.length === 0) {
  console.log("No SQL migrations found.");
  process.exit(0);
}

const client = new Client({
  connectionString: databaseUrl,
  ssl: /sslmode=(require|verify-full|verify-ca)/.test(databaseUrl)
    ? { rejectUnauthorized: true }
    : undefined,
});

try {
  await client.connect();

  await client.query(`
    create table if not exists public.schema_migrations (
      filename text primary key,
      checksum text not null,
      applied_at timestamptz not null default now()
    )
  `);

  const { rows } = await client.query(
    "select filename, checksum from public.schema_migrations",
  );
  const applied = new Map(rows.map((row) => [row.filename, row.checksum]));

  for (const filename of files) {
    const sql = readFileSync(join(migrationsDirectory, filename), "utf8");
    const checksum = createHash("sha256").update(sql).digest("hex");
    const previous = applied.get(filename);

    if (previous) {
      if (previous !== checksum) {
        throw new Error(
          `${filename} has changed since it was applied. Create a new migration instead of editing history.`,
        );
      }
      console.log(`skip    ${filename}`);
      continue;
    }

    console.log(`apply   ${filename}`);

    await client.query("begin");
    try {
      await client.query(sql);
      await client.query(
        "insert into public.schema_migrations (filename, checksum) values ($1, $2)",
        [filename, checksum],
      );
      await client.query("commit");
    } catch (error) {
      await client.query("rollback");
      throw error;
    }
  }

  console.log("");
  console.log(`Database is up to date (${files.length} migration files).`);
} catch (error) {
  console.error("");
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  await client.end().catch(() => undefined);
}

function printUsage() {
  console.log(`
Apply the Jagruti Foods database migrations.

Usage:
  npm run db:migrate

Environment:
  DATABASE_URL is required. The Neon pooled connection string is recommended.
  The script reads .env.local and .env automatically.
`);
}

function loadEnvFile(path) {
  if (!existsSync(path)) return;

  const lines = readFileSync(path, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const match = trimmed.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!match) continue;

    const [, key, rawValue] = match;
    if (process.env[key] !== undefined) continue;

    let value = rawValue.trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}
