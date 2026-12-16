import { existsSync, statSync } from "node:fs";
const path = "public/foundry/light.bin";
if (
  !existsSync(path) ||
  ["level", "bake"].some(
    (name) =>
      statSync("foundry/" + name + ".mjs").mtimeMs > statSync(path).mtimeMs,
  )
)
  await import("./bake.mjs");
