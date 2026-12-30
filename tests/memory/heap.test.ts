import { execFile } from "node:child_process";
import { dirname, resolve } from "node:path";
import { env } from "node:process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { expect, it } from "vitest";

import { createGeneratedProject } from "better-tailwindcss:tests/utils/project.js";


const execFileAsync = promisify(execFile);

const eslintPackageJson = fileURLToPath(import.meta.resolve("eslint/package.json"));
const eslintBinary = resolve(dirname(eslintPackageJson), "bin/eslint.js");

// lints with the build of the plugin, like the e2e tests
const configFile = resolve(import.meta.dirname, "../bench/eslint/eslint.config.js");

// tailwind's caches outgrow this heap within the first 100 files, unless the worker releases its contexts.
// a worker that runs out of memory only fails once a call times out, a short timeout makes it fail fast
it("should lint a large project with a small heap", { timeout: 300_000 }, async () => {
  using project = createGeneratedProject({ files: 100 });

  const { stdout } = await execFileAsync(process.execPath, [eslintBinary, "--config", configFile, "--format", "json", "./src"], {
    cwd: project.directory,
    env: { ...env, NODE_OPTIONS: "--max-old-space-size=512", SYNCKIT_TIMEOUT: "5000" },
    maxBuffer: 256 * 1024 * 1024
  });

  const results: { fatalErrorCount: number; filePath: string; }[] = JSON.parse(stdout);

  expect(results.filter(({ filePath }) => filePath.endsWith(".jsx"))).toHaveLength(100);
  expect(results.every(({ fatalErrorCount }) => fatalErrorCount === 0)).toBe(true);
});
