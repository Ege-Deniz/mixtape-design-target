import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";

const files = [
  ...readdirSync("src").filter((name) => name.endsWith(".js")).map((name) => `src/${name}`),
  "scripts/build.mjs",
  "scripts/lint.mjs",
];

let failed = false;
for (const file of files) {
  const check = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  if (check.status !== 0) {
    process.stderr.write(check.stderr || `${file} failed to parse\n`);
    failed = true;
    continue;
  }
  const source = readFileSync(file, "utf8");
  const banned = "debug" + "ger";
  if (new RegExp(`\\b${banned}\\b`).test(source)) {
    process.stderr.write(`${file} contains a ${banned} statement\n`);
    failed = true;
  }
}

if (failed) process.exit(1);
console.log(`lint ok · ${files.length} files`);
