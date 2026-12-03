// Splices ensureSchema into backend/core.mjs: reads migrations/*.sql verbatim,
// so the Worker bootstraps a fresh D1 (no "no such table" 500s) with exactly
// the schema the migrations define. Run after changing any migration:
//   node scripts/schema-patch.mjs
import { readFileSync, writeFileSync, readdirSync } from "node:fs";

const dir = "migrations";
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
const stmts = [];
for (const f of files) {
  const text = readFileSync(`${dir}/${f}`, "utf8");
  for (const raw of text.split(";")) {
    const body = raw
      .split("\n")
      .filter((l) => !l.trim().startsWith("--"))
      .join("\n")
      .trim();
    if (!body) continue;
    stmts.push(body.replace(/INSERT INTO/g, "INSERT OR IGNORE INTO"));
  }
}

const out = `
// The schema the Worker bootstraps itself: a fresh D1 database (a new
// environment, the build check's ephemeral serve) has no tables when the first
// /api or /m request lands, and every route would 500 on "no such table".
// Generated verbatim from migrations/*.sql by scripts/schema-patch.mjs; the
// seeds are INSERT OR IGNORE so this stays a no-op wherever the migrations
// already ran. Regenerate with: node scripts/schema-patch.mjs
const SCHEMA_STATEMENTS = [
${stmts.map((s) => "  " + JSON.stringify(s) + ",").join("\n")}
];

let schemaReady = null;

export function ensureSchema(db) {
  if (!db) return Promise.resolve();
  if (!schemaReady) {
    schemaReady = db
      .batch(SCHEMA_STATEMENTS.map((sql) => db.prepare(sql)))
      .catch((error) => {
        schemaReady = null;
        throw error;
      });
  }
  return schemaReady;
}
`;

const p = "backend/core.mjs";
let s = readFileSync(p, "utf8");
let cut = s.indexOf("const SCHEMA_STATEMENTS");
if (cut < 0) cut = s.indexOf("const SCHEMA_SQL");
if (cut < 0) throw new Error("schema block anchor not found in backend/core.mjs");
s = s.slice(0, cut) + out;
writeFileSync(p, s);
console.log("spliced", stmts.length, "statements,", out.length, "chars");
