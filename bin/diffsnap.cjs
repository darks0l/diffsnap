#!/usr/bin/env node

const main = async () => {
  const mod = await import("../dist/cli.js");
  if (typeof mod.main === "function") {
    await mod.main(process.argv.slice(2));
  }
};

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`diffsnap: ${message}`);
  process.exitCode = 2;
});
