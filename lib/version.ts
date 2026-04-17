import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function getVersion(): Promise<string> {
  const candidates = [
    path.join(__dirname, "../package.json"),
    path.join(__dirname, "../../package.json"),
  ];
  for (const candidate of candidates) {
    if (!fs.existsSync(candidate)) continue;
    const pkg = JSON.parse(fs.readFileSync(candidate, "utf-8"));
    if (pkg?.name === "caniuse-sync" && typeof pkg.version === "string") {
      return pkg.version;
    }
  }
  return "unknown";
}
