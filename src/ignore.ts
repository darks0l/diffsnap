const DEFAULT_IGNORED = new Set([".diffsnap", ".git", "node_modules"]);

export const shouldIgnorePath = (relativePath: string): boolean => {
  const normalized = relativePath.replace(/\\/g, "/");
  if (!normalized) {
    return false;
  }

  const parts = normalized.split("/");
  return parts.some((part) => DEFAULT_IGNORED.has(part));
};
