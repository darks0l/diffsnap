import type { DiffResult, Snapshot } from "./types.js";

export const diffSnapshots = (a: Snapshot, b: Snapshot): DiffResult => {
  const added: string[] = [];
  const removed: string[] = [];
  const modified: string[] = [];

  const aFiles = a.files;
  const bFiles = b.files;

  for (const filePath of Object.keys(bFiles)) {
    if (!(filePath in aFiles)) {
      added.push(filePath);
      continue;
    }

    if (aFiles[filePath].hash !== bFiles[filePath].hash) {
      modified.push(filePath);
    }
  }

  for (const filePath of Object.keys(aFiles)) {
    if (!(filePath in bFiles)) {
      removed.push(filePath);
    }
  }

  added.sort();
  removed.sort();
  modified.sort();

  return {
    added,
    removed,
    modified,
    hasDiff: added.length > 0 || removed.length > 0 || modified.length > 0
  };
};

export const formatDiff = (diff: DiffResult): string => {
  if (!diff.hasDiff) {
    return "No differences.";
  }

  const lines: string[] = [];

  if (diff.added.length > 0) {
    lines.push("Added:");
    for (const file of diff.added) {
      lines.push(`  + ${file}`);
    }
  }

  if (diff.removed.length > 0) {
    lines.push("Removed:");
    for (const file of diff.removed) {
      lines.push(`  - ${file}`);
    }
  }

  if (diff.modified.length > 0) {
    lines.push("Modified:");
    for (const file of diff.modified) {
      lines.push(`  ~ ${file}`);
    }
  }

  return lines.join("\n");
};
