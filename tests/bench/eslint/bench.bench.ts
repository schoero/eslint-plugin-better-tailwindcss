import { execFile } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { loadESLint } from "eslint";
import { test } from "vitest";

import { createGeneratedProject } from "better-tailwindcss:tests/utils/project.js";


const execFileAsync = promisify(execFile);

const eslintPackageJson = fileURLToPath(await import.meta.resolve("eslint/package.json"));
const eslintBinary = resolve(dirname(eslintPackageJson), "bin/eslint.js");
const configFile = resolve(import.meta.dirname, "./eslint.config.js");

// the default of at least 64 runs per task would take minutes for runs that take seconds
const iterations = 3;

test("bench/eslint", async ({ bench }) => {

  using project = createGeneratedProject({ files: 60 });

  // the cache and the tailwind worker live as long as the process, a cold run like in CI needs a new one.
  // every run starts a new process, so a warm-up run would measure nothing
  await bench("ESLint recommended (cold)", async () => {
    await execFileAsync(process.execPath, [eslintBinary, "--config", configFile, "./src"], {
      cwd: project.directory,
      maxBuffer: 64 * 1024 * 1024
    });
  }).run({ iterations, time: 0, warmup: false });

  const ESLint = await loadESLint();

  const eslint = new ESLint({
    cwd: project.directory,
    overrideConfigFile: configFile
  });

  // the warm-up run fills the cache, the measured runs are answered from it
  await bench("ESLint recommended (warm)", async () => {
    await eslint.lintFiles("./src");
  }).run({ iterations, time: 0, warmupIterations: 1, warmupTime: 0 });

});
