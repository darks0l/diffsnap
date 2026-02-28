import { rm } from "node:fs/promises";

await rm("dist", { recursive: true, force: true });
await rm("dist-cjs", { recursive: true, force: true });
await rm(".diffsnap", { recursive: true, force: true });
