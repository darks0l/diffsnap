#!/usr/bin/env node

import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { diffSnapshots, formatDiff } from "./diff.js";
import { cleanSnapshots, deleteSnapshot, listSnapshots, readSnapshot, saveSnapshot } from "./snapshot.js";
import { watchForChanges } from "./watch.js";

const printHelp = (): void => {
  console.log(`diffsnap commands:
  diffsnap snap <name> [dir]
  diffsnap diff <a> <b> [--json]
  diffsnap list
  diffsnap show <name>
  diffsnap delete <name>
  diffsnap watch [dir]
  diffsnap clean`);
};

export const main = async (argv: string[]): Promise<void> => {
  const [command, ...rest] = argv;
  const cwd = process.cwd();

  if (!command || command === "--help" || command === "-h") {
    printHelp();
    return;
  }

  switch (command) {
    case "snap": {
      const [name, dirArg] = rest;
      if (!name) {
        throw new Error("Usage: diffsnap snap <name> [dir]");
      }

      const rootDir = path.resolve(dirArg ?? cwd);
      const snapshot = await saveSnapshot(name, rootDir);
      console.log(`Saved snapshot '${snapshot.name}' with ${Object.keys(snapshot.files).length} files.`);
      return;
    }

    case "diff": {
      const json = rest.includes("--json");
      const params = rest.filter((arg) => arg !== "--json");
      const [aName, bName] = params;
      if (!aName || !bName) {
        throw new Error("Usage: diffsnap diff <a> <b> [--json]");
      }

      const a = await readSnapshot(aName, cwd);
      const b = await readSnapshot(bName, cwd);
      const diff = diffSnapshots(a, b);

      if (json) {
        console.log(JSON.stringify(diff, null, 2));
      } else {
        console.log(formatDiff(diff));
      }

      process.exitCode = diff.hasDiff ? 1 : 0;
      return;
    }

    case "list": {
      const snapshots = await listSnapshots(cwd);
      if (snapshots.length === 0) {
        console.log("No snapshots found.");
        return;
      }

      for (const snapshot of snapshots) {
        console.log(`${snapshot.name}\t${snapshot.createdAt}\t${Object.keys(snapshot.files).length} files`);
      }
      return;
    }

    case "show": {
      const [name] = rest;
      if (!name) {
        throw new Error("Usage: diffsnap show <name>");
      }

      const snapshot = await readSnapshot(name, cwd);
      console.log(JSON.stringify(snapshot, null, 2));
      return;
    }

    case "delete": {
      const [name] = rest;
      if (!name) {
        throw new Error("Usage: diffsnap delete <name>");
      }

      await deleteSnapshot(name, cwd);
      console.log(`Deleted snapshot '${name}'.`);
      return;
    }

    case "watch": {
      const [dirArg] = rest;
      const rootDir = path.resolve(dirArg ?? cwd);
      await watchForChanges(rootDir);
      return;
    }

    case "clean": {
      await cleanSnapshots(cwd);
      console.log("Removed all snapshots.");
      return;
    }

    default:
      throw new Error(`Unknown command: ${command}`);
  }
};

const isDirectRun = process.argv[1]
  ? path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))
  : false;

if (isDirectRun) {
  main(process.argv.slice(2)).catch((error) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`diffsnap: ${message}`);
    process.exitCode = 2;
  });
}
