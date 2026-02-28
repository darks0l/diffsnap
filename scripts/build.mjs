import { rm, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";

const run = (command, args) =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit", shell: process.platform === "win32" });
    child.on("exit", (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(`${command} ${args.join(" ")} failed with code ${code}`));
    });
    child.on("error", reject);
  });

await rm("dist", { recursive: true, force: true });
await rm("dist-cjs", { recursive: true, force: true });

await run("npx", ["tsc", "-p", "tsconfig.json"]);
await run("npx", ["tsc", "-p", "tsconfig.cjs.json"]);

await writeFile("dist-cjs/package.json", '{"type":"commonjs"}\n', "utf8");
