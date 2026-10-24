#!/usr/bin/env node
/**
 * Create or promote the first Jagruti Foods admin account.
 *
 * A new account is registered through the Neon Auth REST API, then promoted
 * with direct SQL. An existing Neon Auth account is looked up in
 * neon_auth."user" and allowlisted without changing its password.
 *
 * Usage:
 *   npm run create-admin -- --email owner@example.com --name "Owner Name"
 *   npm run create-admin -- --email owner@example.com --password "secret" --role admin
 *
 * Environment fallbacks: ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME, ADMIN_ROLE.
 * Requires DATABASE_URL and NEON_AUTH_BASE_URL.
 */

import { existsSync, readFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { Client } from "pg";

loadEnvFile(".env.local");
loadEnvFile(".env");

const args = parseArgs(process.argv.slice(2));

if (args.help) {
  printUsage();
  process.exit(0);
}

const baseUrl = (process.env.NEON_AUTH_BASE_URL ?? "").replace(/\/+$/, "");
const databaseUrl = process.env.DATABASE_URL ?? "";

if (!baseUrl || !databaseUrl) {
  console.error(
    "Missing NEON_AUTH_BASE_URL or DATABASE_URL.\n" +
      "Add them to .env.local (see .env.example) and run this script again.",
  );
  process.exit(1);
}

let email = args.email || process.env.ADMIN_EMAIL || "";
let password = args.password || process.env.ADMIN_PASSWORD || "";
let name = args.name || process.env.ADMIN_NAME || "";
const role = normaliseRole(args.role || process.env.ADMIN_ROLE || "admin");

if (!["admin", "staff"].includes(role)) {
  console.error('Role must be either "admin" or "staff".');
  process.exit(1);
}

const prompt = createInterface({ input, output });

if (!email) {
  email = (await prompt.question("Admin email: ")).trim();
}
if (!name) {
  name = (await prompt.question("Full name: ")).trim();
}

email = email.toLowerCase();
name = name || email.split("@")[0];

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  prompt.close();
  console.error("Enter a valid email address.");
  process.exit(1);
}

prompt.close();

const client = new Client({
  connectionString: databaseUrl,
  ssl: /sslmode=(require|verify-full|verify-ca)/.test(databaseUrl)
    ? { rejectUnauthorized: true }
    : undefined,
});

try {
  await client.connect();

  let user = await findAuthUser(email);

  if (user) {
    console.log(`Found existing Neon Auth account for ${email}.`);
  } else {
    if (!password) {
      password = await askHidden("Password (min 8 characters): ");
      const confirmation = await askHidden("Confirm password: ");
      if (password !== confirmation) {
        console.error("Passwords do not match.");
        process.exit(1);
      }
    }

    if (password.length < 8) {
      console.error("Password must be at least 8 characters.");
      process.exit(1);
    }

    user = await signUp(email, password, name);
    console.log(`Created Neon Auth account for ${email}.`);
  }

  await client.query(
    `insert into public.profiles (user_id, full_name, role)
     values ($1::uuid, $2, $3::public.app_role)
     on conflict (user_id) do update
       set full_name = excluded.full_name,
           role = excluded.role`,
    [user.id, name, role],
  );

  const hasRoleColumn = await client.query(
    `select 1
     from information_schema.columns
     where table_schema = 'neon_auth'
       and table_name = 'user'
       and column_name = 'role'`,
  );

  if (hasRoleColumn.rowCount > 0) {
    await client.query(
      `update neon_auth."user" set role = $2 where id = $1::uuid`,
      [user.id, role === "admin" ? "admin" : "user"],
    );
  } else {
    console.warn(
      "Warning: neon_auth.user has no role column. Team role changes through the admin API may fail until Managed Auth is fully enabled.",
    );
  }

  console.log("");
  console.log(`Ready: ${name} <${email}> · ${role}`);
  console.log("Sign in at /login with this email and password.");
  if (user.existing && !args.password) {
    console.log("The existing password was left unchanged.");
  }
} catch (error) {
  console.error("");
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  await client.end().catch(() => undefined);
}

async function findAuthUser(targetEmail) {
  const result = await client.query(
    `select id, email, role
     from neon_auth."user"
     where lower(email) = lower($1)
     limit 1`,
    [targetEmail],
  );

  const row = result.rows[0];
  return row ? { ...row, existing: true } : null;
}

async function signUp(targetEmail, targetPassword, targetName) {
  const response = await fetch(`${baseUrl}/sign-up/email`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: process.env.APP_URL ?? "http://localhost:3000",
    },
    body: JSON.stringify({
      email: targetEmail,
      password: targetPassword,
      name: targetName,
    }),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.user?.id) {
    const message =
      data?.message ?? data?.error ?? `HTTP ${response.status} ${response.statusText}`;

    if (/already|exists|registered/i.test(String(message))) {
      const existing = await findAuthUser(targetEmail);
      if (existing) return existing;
    }

    throw new Error(`Could not create the Neon Auth account: ${message}`);
  }

  return { id: data.user.id, email: targetEmail, role: data.user.role, existing: false };
}

function parseArgs(argv) {
  const parsed = {
    email: "",
    password: "",
    name: "",
    role: "",
    help: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const [flag, inlineValue] = arg.includes("=")
      ? [arg.slice(0, arg.indexOf("=")), arg.slice(arg.indexOf("=") + 1)]
      : [arg, undefined];

    const next = () => {
      if (inlineValue !== undefined) return inlineValue;
      index += 1;
      return argv[index] ?? "";
    };

    switch (flag) {
      case "--email":
        parsed.email = next();
        break;
      case "--password":
        parsed.password = next();
        break;
      case "--name":
        parsed.name = next();
        break;
      case "--role":
        parsed.role = next();
        break;
      case "--help":
      case "-h":
        parsed.help = true;
        break;
      default:
        if (arg.startsWith("-")) {
          console.error(`Unknown option: ${arg}`);
          printUsage();
          process.exit(1);
        }
    }
  }

  return parsed;
}

function normaliseRole(value) {
  return String(value ?? "").trim().toLowerCase();
}

function printUsage() {
  console.log(`
Create a Jagruti Foods admin or staff account.

Usage:
  npm run create-admin -- --email owner@example.com --name "Owner Name"
  npm run create-admin -- --email owner@example.com --password "secret"

Options:
  --email <address>      Sign-in email (or ADMIN_EMAIL)
  --password <password>  Sign-in password for a new account (or ADMIN_PASSWORD)
  --name <full name>     Display name (or ADMIN_NAME)
  --role <admin|staff>   Role, defaults to admin (or ADMIN_ROLE)
  -h, --help             Show this help

Environment:
  DATABASE_URL and NEON_AUTH_BASE_URL are required.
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

async function askHidden(question) {
  if (!input.isTTY) {
    const hiddenPrompt = createInterface({ input, output });
    const answer = await hiddenPrompt.question(question);
    hiddenPrompt.close();
    return answer;
  }

  return new Promise((resolve) => {
    output.write(question);
    input.resume();
    input.setRawMode(true);
    input.setEncoding("utf8");

    let value = "";

    const onData = (char) => {
      if (char === "\n" || char === "\r" || char === "\u0004") {
        cleanup();
        output.write("\n");
        resolve(value);
        return;
      }
      if (char === "\u0003") {
        cleanup();
        output.write("\n");
        process.exit(130);
      }
      if (char === "\u007f" || char === "\b") {
        value = value.slice(0, -1);
        return;
      }
      value += char;
    };

    const cleanup = () => {
      input.setRawMode(false);
      input.pause();
      input.removeListener("data", onData);
    };

    input.on("data", onData);
  });
}
