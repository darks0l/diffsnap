import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm, readdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { cleanSnapshots, deleteSnapshot, listSnapshots, readSnapshot, saveSnapshot } from "../dist/snapshot.js";
import { diffSnapshots } from "../dist/diff.js";

const makeTempDir = async () => mkdtemp(path.join(os.tmpdir(), "diffsnap-test-"));

test("save/list/show snapshot", async () => {
  const root = await makeTempDir();
  try {
    await writeFile(path.join(root, "a.txt"), "hello", "utf8");
    await mkdir(path.join(root, "nested"));
    await writeFile(path.join(root, "nested", "b.txt"), "world", "utf8");

    await saveSnapshot("one", root);
    const snapshots = await listSnapshots(root);
    assert.equal(snapshots.length, 1);
    assert.equal(snapshots[0].name, "one");

    const shown = await readSnapshot("one", root);
    assert.ok(shown.files["a.txt"]);
    assert.ok(shown.files["nested/b.txt"]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("diff detects add/remove/modify", async () => {
  const root = await makeTempDir();
  try {
    await writeFile(path.join(root, "a.txt"), "v1", "utf8");
    await writeFile(path.join(root, "b.txt"), "unchanged", "utf8");
    await saveSnapshot("a", root);

    await writeFile(path.join(root, "a.txt"), "v2", "utf8");
    await rm(path.join(root, "b.txt"));
    await writeFile(path.join(root, "c.txt"), "new", "utf8");
    await saveSnapshot("b", root);

    const a = await readSnapshot("a", root);
    const b = await readSnapshot("b", root);
    const diff = diffSnapshots(a, b);

    assert.equal(diff.hasDiff, true);
    assert.deepEqual(diff.added, ["c.txt"]);
    assert.deepEqual(diff.removed, ["b.txt"]);
    assert.deepEqual(diff.modified, ["a.txt"]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("delete and clean snapshots", async () => {
  const root = await makeTempDir();
  try {
    await writeFile(path.join(root, "x.txt"), "x", "utf8");
    await saveSnapshot("x", root);
    await saveSnapshot("y", root);

    await deleteSnapshot("x", root);
    const afterDelete = await listSnapshots(root);
    assert.equal(afterDelete.length, 1);
    assert.equal(afterDelete[0].name, "y");

    await cleanSnapshots(root);
    const entries = await readdir(root);
    assert.equal(entries.includes(".diffsnap"), false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
