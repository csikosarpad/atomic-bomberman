import fs from "node:fs";
import path from "node:path";

const mode = (process.argv[2] ?? "").trim().toLowerCase();

const sourceByMode = {
  local: ".env.local.local.example",
  live: ".env.local.live.example",
};

if (!(mode in sourceByMode)) {
  console.error("Usage: node scripts/switch-env.mjs <local|live>");
  process.exit(1);
}

const sourcePath = path.join(sourceByMode[mode]);
const targetPath = path.join(".env.local");

if (!fs.existsSync(sourcePath)) {
  console.error(`Missing source file: ${sourcePath}`);
  process.exit(1);
}

fs.copyFileSync(sourcePath, targetPath);
console.log(`Switched environment to '${mode}' using ${sourcePath} -> ${targetPath}`);
