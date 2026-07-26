import fs from "node:fs";
import path from "node:path";

const sourcePath = path.join("src", "config", "levels.json");
const targetPath = path.join("public", "config", "levels.json");

fs.mkdirSync(path.dirname(targetPath), { recursive: true });
fs.copyFileSync(sourcePath, targetPath);

console.log(`Synced ${sourcePath} -> ${targetPath}`);
