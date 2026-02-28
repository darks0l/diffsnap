# diffsnap

A filesystem snapshot and diff CLI tool with SHA-256 content hashing.

## Install

```bash
npm install
npm run build
```

## CLI

```bash
diffsnap snap <name> [dir]
diffsnap diff <a> <b> [--json]
diffsnap list
diffsnap show <name>
diffsnap delete <name>
diffsnap watch [dir]
diffsnap clean
```

## Behavior

- Snapshots are stored as JSON in `.diffsnap/` under the target directory.
- `diffsnap diff` exits with code `0` when no differences are found.
- `diffsnap diff` exits with code `1` when differences are found.
- `--json` on `diff` outputs machine-readable JSON.
- `watch` compares the current filesystem against the latest saved snapshot.

## Package

- Name: `diffsnap`
- Version: `1.0.0`
- Author: `Darksol`
- Node: `>=18`
- Runtime dependencies: none

## Development

```bash
npm run build
npm test
```
