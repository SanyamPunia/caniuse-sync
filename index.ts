#!/usr/bin/env node

import { checkStatus, CheckResult } from "./lib/check.js";
import { runUpdate } from "./lib/update.js";
import { getVersion } from "./lib/version.js";

const args = process.argv.slice(2);
const isCheckOnly = args.includes("--check-only");
const isForce = args.includes("--force");
const showHelp = args.includes("--help") || args.includes("-h");
const showVersion = args.includes("--version") || args.includes("-v");

const helpText = `
caniuse-sync

A minimal CLI tool to automatically update outdated caniuse-lite database.

Usage:
  caniuse-sync [options]

Options:
  --check-only    Only check if update is needed, don't update
  --force         Force update regardless of current status
  --help, -h      Show this help message
  --version, -v   Show version

Examples:
  caniuse-sync              # Check and update if needed
  caniuse-sync --check-only # Only check status
  caniuse-sync --force      # Force update
`;

function describeStatus(status: CheckResult): string {
  const installed = status.installedVersion ?? "not installed";
  switch (status.reason) {
    case "missing":
      return "caniuse-lite is not installed";
    case "version-behind":
      return `caniuse-lite ${installed} is behind latest ${status.latestVersion}`;
    case "mtime-stale":
      return `caniuse-lite ${installed} looks stale (last modified ${status.ageDays}d ago, registry unreachable)`;
    case "current":
      return `caniuse-lite ${installed} is the latest`;
    case "unknown":
      return `caniuse-lite ${installed} installed (registry unreachable, age ${status.ageDays}d)`;
  }
}

async function main(): Promise<void> {
  if (showHelp) {
    console.log(helpText);
    process.exit(0);
  }

  if (showVersion) {
    const version = await getVersion();
    console.log(`caniuse-sync v${version}`);
    process.exit(0);
  }

  try {
    if (isForce) {
      console.log("Forcing browserslist update...");
      await runUpdate();
      console.log("Browserslist database updated.");
      process.exit(0);
    }

    const status = await checkStatus();
    console.log(describeStatus(status));

    if (isCheckOnly) {
      process.exit(status.outdated ? 1 : 0);
    }

    if (status.outdated) {
      console.log("Updating caniuse-lite...");
      await runUpdate();
      console.log("Browserslist database updated.");
    }
    process.exit(0);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`Error: ${errorMessage}`);
    process.exit(1);
  }
}

main();
