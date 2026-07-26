import fs from "node:fs";
import path from "node:path";

const sourcePath = path.join("src", "config", "levels.json");
const targetPath = path.join("backend", "sql", "002_seed_levels_from_src_config.sql");

const source = JSON.parse(fs.readFileSync(sourcePath, "utf8"));
const levels = Array.isArray(source.levels) ? source.levels : [];

const escapeSql = (value) => String(value).replaceAll("\\", "\\\\").replaceAll("'", "''");

const lines = [
  "-- Seed current src/config/levels.json into atbomb_levels",
  "-- Safe to run multiple times, uses upsert by level_key.",
  "",
  "START TRANSACTION;",
  "",
];

for (const level of levels) {
  const levelKey = escapeSql(level.id ?? "");
  const levelName = escapeSql(level.name ?? level.id ?? "");
  const levelPath = level.path == null ? null : escapeSql(level.path);
  const payloadJson = escapeSql(JSON.stringify(level));

  lines.push("INSERT INTO atbomb_levels (level_key, name, path, payload_json, version)");
  lines.push(`VALUES ('${levelKey}', '${levelName}', ${levelPath === null ? "NULL" : `'${levelPath}'`}, '${payloadJson}', 1)`);
  lines.push("ON DUPLICATE KEY UPDATE");
  lines.push("  name = VALUES(name),");
  lines.push("  path = VALUES(path),");
  lines.push("  payload_json = VALUES(payload_json),");
  lines.push("  version = atbomb_levels.version + 1;");
  lines.push("");
}

lines.push("COMMIT;");
lines.push("");

fs.mkdirSync(path.dirname(targetPath), { recursive: true });
fs.writeFileSync(targetPath, lines.join("\n"));

console.log(`Generated: ${targetPath} (${levels.length} levels)`);
