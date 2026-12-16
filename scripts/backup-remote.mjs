import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";

const tables = [
  "auth.users", "auth.identities", "public.categories", "public.months",
  "public.income_entries", "public.bills", "public.items",
];

function run(command, args, failure, input) {
  const result = spawnSync(command, args, {
    input, encoding: "utf8", maxBuffer: 256 * 1024 * 1024,
  });
  // CLI output can contain credentials and personal records.
  if (result.status !== 0) throw new Error(result.error?.code ?? failure);
  return result.stdout;
}

// Use the linked project's temporary credentials without executing CLI output.
const args = ["db", "dump", "--remote", "--data-only", "--dry-run"];
const windows = process.platform === "win32";
const plan = run(
  windows ? "cmd.exe" : "supabase",
  windows ? ["/d", "/c", "supabase", ...args] : args,
  "Could not connect. Check Supabase login and project link.",
);
const keys = ["PGHOST", "PGPORT", "PGUSER", "PGPASSWORD", "PGDATABASE"];
const values = keys.map((key) => {
  const match = plan.match(new RegExp(`^export ${key}="([^"\\r\\n]+)"$`, "m"));
  if (!match) throw new Error(`Unexpected Supabase CLI output for ${key}`);
  return match[1];
});

const config = readFileSync("supabase/config.toml", "utf8");
const project = config.match(/^project_id\s*=\s*"([^"]+)"/m)?.[1];
if (!project) throw new Error("Missing local Supabase project_id");

// Pass secrets through stdin, never through command arguments or files.
const setup = keys.map((key) => `IFS= read -r ${key} && export ${key}`).join("\n");
const dump = run("docker", [
  "exec", "-i", `supabase_db_${project}`, "sh", "-ec",
  `${setup}\nexport PGSSLMODE=require\nexec pg_dump "$@"`, "backup",
  "--role=postgres", "--data-only", "--column-inserts", "--rows-per-insert=1000000",
  "--no-owner", "--no-privileges", ...tables.map((table) => `--table=${table}`),
], "Remote dump failed. Check Docker, the local Supabase stack and remote access.",
values.join("\n") + "\n");

for (const table of tables) {
  const [schema, name] = table.split(".");
  if (!dump.includes(`Data for Name: ${name}; Type: TABLE DATA; Schema: ${schema};`)) {
    throw new Error(`Missing table in dump: ${table}`);
  }
}

// Supabase seed files accept SQL only. Strip the matching psql guard commands.
const guard = dump.match(/^\\restrict ([A-Za-z0-9]+)$/m)?.[1];
const sql = guard
  ? dump.replace(`\\restrict ${guard}`, "").replace(`\\unrestrict ${guard}`, "")
  : dump;
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const file = `backups/remote-${stamp}.sql`;
mkdirSync("supabase/backups", { recursive: true, mode: 0o700 });
writeFileSync(`supabase/${file}.tmp`, sql, { flag: "wx", mode: 0o600 });
renameSync(`supabase/${file}.tmp`, `supabase/${file}`);
console.log(`Saved supabase/${file}`);
console.log(`To replace local data: npx supabase db reset --sql-paths ${file}`);
