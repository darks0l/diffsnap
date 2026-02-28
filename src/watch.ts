import { createSnapshotObject, getLatestSnapshot } from "./snapshot.js";
import { diffSnapshots, formatDiff } from "./diff.js";
import type { DiffResult } from "./types.js";

const summarize = (diff: DiffResult): string => JSON.stringify(diff);

export const watchForChanges = async (rootDir: string, intervalMs = 1000): Promise<void> => {
  const baseline = await getLatestSnapshot(rootDir);
  if (!baseline) {
    throw new Error("No snapshots found. Create one with `diffsnap snap <name>` first.");
  }

  console.log(`Watching ${rootDir} against snapshot \"${baseline.name}\"...`);

  let lastKey = "";
  const check = async (): Promise<void> => {
    const current = await createSnapshotObject("__watch_current__", rootDir);
    const diff = diffSnapshots(baseline, current);
    const key = summarize(diff);

    if (key === lastKey) {
      return;
    }

    lastKey = key;
    const timestamp = new Date().toISOString();
    if (diff.hasDiff) {
      console.log(`[${timestamp}] Changes detected:`);
      console.log(formatDiff(diff));
      process.exitCode = 1;
    } else {
      console.log(`[${timestamp}] No differences.`);
      process.exitCode = 0;
    }
  };

  await check();

  const timer = setInterval(() => {
    check().catch((error) => {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`watch error: ${message}`);
    });
  }, intervalMs);

  const stop = () => {
    clearInterval(timer);
    process.exit();
  };

  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);

  await new Promise<void>(() => {
    // Keep the process alive until interrupted.
  });
};
