export const SNAPSHOT_DIR_NAME = ".diffsnap";

export interface FileEntry {
  hash: string;
  size: number;
  mtimeMs: number;
}

export interface Snapshot {
  name: string;
  rootDir: string;
  createdAt: string;
  files: Record<string, FileEntry>;
}

export interface DiffResult {
  added: string[];
  removed: string[];
  modified: string[];
  hasDiff: boolean;
}
