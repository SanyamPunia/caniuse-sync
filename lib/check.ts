import fs from "fs";
import path from "path";
import https from "https";

const MTIME_FALLBACK_THRESHOLD_DAYS = 30;
const REGISTRY_TIMEOUT_MS = 3000;

interface CaniuseLiteLocation {
  packageJsonPath: string;
}

interface CaniuseLiteInstall {
  version: string;
  ageDays: number;
}

export interface CheckResult {
  outdated: boolean;
  reason: "missing" | "version-behind" | "mtime-stale" | "current" | "unknown";
  installedVersion: string | null;
  latestVersion: string | null;
  ageDays: number | null;
}

function findCaniuseLite(): CaniuseLiteLocation | null {
  const candidates = [
    path.resolve(process.cwd(), "node_modules/caniuse-lite"),
    path.resolve(process.cwd(), "../node_modules/caniuse-lite"),
    path.resolve(process.cwd(), "../../node_modules/caniuse-lite"),
  ];

  for (const dir of candidates) {
    const packageJsonPath = path.join(dir, "package.json");
    if (fs.existsSync(packageJsonPath)) {
      return { packageJsonPath };
    }
  }
  return null;
}

function readInstall(): CaniuseLiteInstall | null {
  const location = findCaniuseLite();
  if (!location) return null;

  const pkg = JSON.parse(fs.readFileSync(location.packageJsonPath, "utf-8"));
  const stats = fs.statSync(location.packageJsonPath);
  const ageDays = Math.floor(
    (Date.now() - stats.mtimeMs) / (24 * 60 * 60 * 1000),
  );

  return {
    version: pkg.version,
    ageDays,
  };
}

function fetchLatestVersion(): Promise<string | null> {
  return new Promise((resolve) => {
    const req = https.get(
      "https://registry.npmjs.org/caniuse-lite/latest",
      { timeout: REGISTRY_TIMEOUT_MS, headers: { accept: "application/json" } },
      (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          resolve(null);
          return;
        }
        let body = "";
        res.setEncoding("utf-8");
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () => {
          try {
            const parsed = JSON.parse(body);
            resolve(typeof parsed.version === "string" ? parsed.version : null);
          } catch {
            resolve(null);
          }
        });
      },
    );
    req.on("timeout", () => req.destroy());
    req.on("error", () => resolve(null));
  });
}

export async function checkStatus(): Promise<CheckResult> {
  const install = readInstall();

  if (!install) {
    return {
      outdated: true,
      reason: "missing",
      installedVersion: null,
      latestVersion: null,
      ageDays: null,
    };
  }

  const latestVersion = await fetchLatestVersion();

  if (latestVersion) {
    const outdated = install.version !== latestVersion;
    return {
      outdated,
      reason: outdated ? "version-behind" : "current",
      installedVersion: install.version,
      latestVersion,
      ageDays: install.ageDays,
    };
  }

  const mtimeStale = install.ageDays > MTIME_FALLBACK_THRESHOLD_DAYS;
  return {
    outdated: mtimeStale,
    reason: mtimeStale ? "mtime-stale" : "unknown",
    installedVersion: install.version,
    latestVersion: null,
    ageDays: install.ageDays,
  };
}
