import fs from "node:fs";
import path from "node:path";

const envPath = path.join(".env.local");

if (!fs.existsSync(envPath)) {
  console.log(".env.local not found. Run 'pnpm env:local' or 'pnpm env:live' first.");
  process.exit(0);
}

const content = fs.readFileSync(envPath, "utf8");
const line = content
  .split(/\r?\n/)
  .map((value) => value.trim())
  .find((value) => value.startsWith("VITE_API_BASE_URL="));

if (!line) {
  console.log("VITE_API_BASE_URL is not set in .env.local");
  process.exit(0);
}

const value = line.slice("VITE_API_BASE_URL=".length).trim();
console.log(`VITE_API_BASE_URL=${value}`);
