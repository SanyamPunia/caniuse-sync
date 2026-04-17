import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cli = path.resolve(__dirname, "../index.js");

function run(args: string[]) {
  return spawnSync("node", [cli, ...args], { encoding: "utf-8" });
}

test("--help prints usage", () => {
  const result = run(["--help"]);
  assert.equal(result.status, 0);
  assert.match(result.stdout, /caniuse-sync/);
  assert.match(result.stdout, /--check-only/);
  assert.match(result.stdout, /--force/);
});

test("-h is an alias for --help", () => {
  const result = run(["-h"]);
  assert.equal(result.status, 0);
  assert.match(result.stdout, /Usage:/);
});

test("--version prints semver", () => {
  const result = run(["--version"]);
  assert.equal(result.status, 0);
  assert.match(result.stdout, /caniuse-sync v\d+\.\d+\.\d+/);
});

test("--check-only exits non-zero when caniuse-lite is missing", () => {
  const result = spawnSync("node", [cli, "--check-only"], {
    encoding: "utf-8",
    cwd: path.resolve(__dirname, ".."),
  });
  assert.equal(result.status, 1);
  assert.match(result.stdout, /not installed|behind|stale/);
});
