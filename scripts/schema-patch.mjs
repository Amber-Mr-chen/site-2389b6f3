// Splices ensureSchema into backend/core.mjs: reads migrations/*.sql verbatim,
// so the Worker bootstraps a fresh D1 (no "no such table" 500s) with exactly
// the schema the migrations define. Run after changing any migration:
//   node scripts/schema-patch.mjs
import { readFileSync, writeFileSync, readdirSync } from "node:fs";

const dir = "migrations";
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
const stmts = [];
for (const f of files) {
  // Strip "--" comment lines BEFORE splitting on ";": a comment that itself
  // contains a semicolon would otherwise leave its tail glued to the next
  // statement (this bug shipped once as "these two complete the directory."
  // at the head of a seed INSERT).
  const text = readFileSync(`${dir}/${f}`, "utf8")
    .split("\n")
    .filter((l) => !l.trim().startsWith("--"))
    .join("\n");
  // Split on ";" only outside single-quoted strings: seed text carries
  // semicolons inside story prose ("a night class in 2003; they kept an
  // allotment"), and a naive split cuts the INSERT in half — the batch then
  // fails with D1_ERROR unrecognized-token and every /api route 500s.
  for (const raw of splitStatements(text)) {
    const body = raw.trim();
    if (!body) continue;
    stmts.push(body.replace(/INSERT INTO/g, "INSERT OR IGNORE INTO"));
  }
}

function splitStatements(text) {
  const out = [];
  let cur = "";
  let inStr = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    cur += ch;
    if (inStr) {
      if (ch === "'") {
        if (text[i + 1] === "'") {
          cur += "'";
          i++;
        } else {
          inStr = false;
        }
      }
    } else if (ch === "'") {
      inStr = true;
    } else if (ch === ";") {
      out.push(cur);
      cur = "";
    }
  }
  if (cur.trim()) out.push(cur);
  return out;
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

// SQLite has no ADD COLUMN IF NOT EXISTS and a D1 batch is atomic: one
// duplicate-column failure aborts the whole bootstrap and every /api route
// then 500s with "error code: 1101" — that outage hit every database where
// migration 0005 had already applied. CREATE/INDEX/INSERT statements are
// idempotent and stay in the batch; each ALTER runs alone, only when its
// column is genuinely missing. Deliberately written without \\s escapes:
// this text passes through a template literal, where a single backslash-s
// collapses to "s" and the pattern never matches again.
const ALTER_RE = /^ALTER TABLE ([A-Za-z_][A-Za-z0-9_]*) ADD COLUMN ([A-Za-z_][A-Za-z0-9_]*)/i;

export function ensureSchema(db) {
  if (!db) return Promise.resolve();
  if (!schemaReady) {
    schemaReady = (async () => {
      const plain = SCHEMA_STATEMENTS.filter((sql) => !ALTER_RE.test(sql));
      await db.batch(plain.map((sql) => db.prepare(sql)));
      for (const sql of SCHEMA_STATEMENTS) {
        const m = sql.match(ALTER_RE);
        if (!m) continue;
        const cols = await db.prepare("SELECT name FROM pragma_table_info(?)").bind(m[1]).all();
        if (!(cols.results ?? []).some((r) => r.name === m[2])) await db.prepare(sql).run();
      }
    })().catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  return schemaReady;
}
`;

const p = "backend/core.mjs";
let s = readFileSync(p, "utf8");
let anchor = s.indexOf("const SCHEMA_STATEMENTS");
if (anchor < 0) anchor = s.indexOf("const SCHEMA_SQL");
if (anchor < 0) throw new Error("schema block anchor not found in backend/core.mjs");
// The generated block OPENS with its comment: cut at the comment's first line,
// not at the code anchor after it, or the old comment above the anchor survives
// and every build stacks one more copy of the block (this shipped once and the
// comment grew by seven lines per build).
const mark = "// The schema the Worker bootstraps itself";
let cut = s.indexOf(mark);
if (cut < 0 || cut > anchor) cut = anchor;
// out opens with its own leading blank line and cut sits right after the line
// break that ends the previous text: strip the leading blank lines and end the
// prefix at exactly one newline, or every run adds one more blank line at the
// seam. out itself ends with a newline, so the file keeps its trailing break.
s = s.slice(0, cut).replace(/\n*$/, "\n") + out.replace(/^\n+/, "");
writeFileSync(p, s);
console.log("spliced", stmts.length, "statements,", out.length, "chars");
