import { createHash } from "node:crypto";
import { readFile, readdir, mkdir, writeFile, rm, stat } from "node:fs/promises";
import * as path from "node:path";
import { shouldIgnorePath } from "./ignore.js";
import { SNAPSHOT_DIR_NAME, type FileEntry, type Snapshot } from "./types.js";

const toPosixPath = (value: string): string => value.split(path.sep).join("/");

const hashFile = async (filePath: string): Promise<string> => {
  const content = await readFile(filePath);
  return createHash("sha256").update(content).digest("hex");
};

const collectFiles = async (rootDir: string, currentDir: string, files: Record<string, FileEntry>): Promise<void> => {
  const entries = await readdir(currentDir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    const relativePath = toPosixPath(path.relative(rootDir, fullPath));

    if (shouldIgnorePath(relativePath)) {
      continue;
    }

    if (entry.isDirectory()) {
      await collectFiles(rootDir, fullPath, files);
      continue;
    }

    if (!entry.isFile()) {
      continue;
    }

    const stats = await stat(fullPath);
    files[relativePath] = {
      hash: await hashFile(fullPath),
      size: stats.size,
      mtimeMs: stats.mtimeMs
    };
  }
};

export const getSnapshotDir = (rootDir: string): string => path.join(rootDir, SNAPSHOT_DIR_NAME);

export const createSnapshotObject = async (name: string, rootDir: string): Promise<Snapshot> => {
  const resolvedRoot = path.resolve(rootDir);
  const files: Record<string, FileEntry> = {};
  await collectFiles(resolvedRoot, resolvedRoot, files);

  return {
    name,
    rootDir: resolvedRoot,
    createdAt: new Date().toISOString(),
    files
  };
};

export const saveSnapshot = async (name: string, rootDir: string): Promise<Snapshot> => {
  const snapshot = await createSnapshotObject(name, rootDir);
  const snapshotDir = getSnapshotDir(snapshot.rootDir);
  await mkdir(snapshotDir, { recursive: true });
  const snapshotPath = path.join(snapshotDir, `${name}.json`);
  await writeFile(snapshotPath, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
  return snapshot;
};

export const readSnapshot = async (name: string, rootDir: string): Promise<Snapshot> => {
  const snapshotPath = path.join(getSnapshotDir(path.resolve(rootDir)), `${name}.json`);
  const raw = await readFile(snapshotPath, "utf8");
  return JSON.parse(raw) as Snapshot;
};

export const listSnapshots = async (rootDir: string): Promise<Snapshot[]> => {
  const snapshotDir = getSnapshotDir(path.resolve(rootDir));
  let files: string[] = [];
  try {
    files = await readdir(snapshotDir);
  } catch {
    return [];
  }

  const snapshots: Snapshot[] = [];
  for (const file of files) {
    if (!file.endsWith(".json")) {
      continue;
    }

    try {
      const raw = await readFile(path.join(snapshotDir, file), "utf8");
      snapshots.push(JSON.parse(raw) as Snapshot);
    } catch {
      // Ignore corrupted snapshot files.
    }
  }

  snapshots.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return snapshots;
};

export const deleteSnapshot = async (name: string, rootDir: string): Promise<void> => {
  const snapshotPath = path.join(getSnapshotDir(path.resolve(rootDir)), `${name}.json`);
  await rm(snapshotPath, { force: true });
};

export const cleanSnapshots = async (rootDir: string): Promise<void> => {
  await rm(getSnapshotDir(path.resolve(rootDir)), { recursive: true, force: true });
};

export const getLatestSnapshot = async (rootDir: string): Promise<Snapshot | null> => {
  const snapshots = await listSnapshots(rootDir);
  if (snapshots.length === 0) {
    return null;
  }
  return snapshots[snapshots.length - 1];
};
