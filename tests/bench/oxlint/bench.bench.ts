import { execFile } from "node:child_process";
import { readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { test } from "vitest";

import { createGeneratedProject } from "better-tailwindcss:tests/utils/project.js";


const execFileAsync = promisify(execFile);

const oxlintPackageJson = fileURLToPath(await import.meta.resolve("oxlint/package.json"));
const oxlintBinary = resolve(dirname(oxlintPackageJson), "bin/oxlint");
const configFile = resolve(import.meta.dirname, "./oxlint.config.js");

// every run starts a new process, so a warm-up run would measure nothing.
// the default of at least 64 runs per task would take minutes for runs that take seconds
const runOptions = { iterations: 3, time: 0, warmup: false };

test("bench/oxlint", async ({ bench }) => {

  using project = createGeneratedProject({ files: 60 });

  // the generated project lives in the ignored `tmp` directory of this repository, which oxlint skips when it walks directories
  const files = readdirSync(project.directory, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.endsWith(".jsx"))
    .map(entry => resolve(entry.parentPath, entry.name));

  await bench("Oxlint recommended", async () => {
    await execFileAsync(oxlintBinary, ["--config", configFile, ...files], {
      cwd: project.directory,
      maxBuffer: 64 * 1024 * 1024
    });
  }).run(runOptions);

});
