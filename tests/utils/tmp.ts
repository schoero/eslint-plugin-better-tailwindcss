import { createHash } from "node:crypto";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { chdir } from "node:process";
import { fileURLToPath } from "node:url";

import eslintPluginBetterTailwindCSS from "better-tailwindcss:configs/config.js";


type TestDirectoryFiles<Files extends Record<string, string>> = {
  [File in keyof Files]: { content: Files[File]; path: File; };
};

interface TestDirectoryOptions {
  /** Creates the directory in the temp directory of the system, where the `node_modules` of this project can't be resolved. */
  outsideProject?: boolean;
  /**
   * Reuses the directory of previous test cases with the same files. The files must not be modified.
   *
   * The worker keeps the Tailwind CSS context of every config path it has seen, which takes up to 200 MB per context.
   * With a new path for every test case, the worker runs out of memory on CI.
   *
   * The directory is only removed in the global teardown, because recreating it would invalidate the cached context.
   */
  reuseDirectory?: boolean;
}

export class TestDirectory<Files extends Record<string, string> = Record<string, string>> {

  private cwd = process.cwd();
  private reuseIdenticalDirectory: boolean;
  private storage: Files | undefined;

  public readonly directory: string;

  constructor(files?: Files, { outsideProject = false, reuseDirectory = false }: TestDirectoryOptions = {}) {
    const directoryName = reuseDirectory
      ? getFilesHash(files)
      : getRandomName();

    this.reuseIdenticalDirectory = reuseDirectory;
    this.directory = resolve(getTestDirectoryBasePath(outsideProject), directoryName);

    mkdirSync(this.directory, { recursive: true });

    chdir(this.directory);

    if(files){
      this.storage = files;

      for(const name in files){
        const path = join(this.directory, name);

        if(reuseDirectory && existsSync(path)){
          continue;
        }

        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, files[name]);
      }
    }

  }

  public get files(): TestDirectoryFiles<Files> {
    const storage = this.storage;
    const directory = this.directory;

    return new Proxy({} as TestDirectoryFiles<Files>, {
      get(_, key) {
        if(typeof key !== "string"){
          return;
        }
        return { content: storage?.[key], path: join(directory, key) };
      }
    });
  }

  public cleanUp() {
    chdir(this.cwd);

    if(!this.reuseIdenticalDirectory){
      cleanUpTestDirectory(this.directory);
    }
  }

  [Symbol.dispose]() {
    this.cleanUp();
  }

}

function getRandomName() {
  return Math.random()
    .toString(36)
    .substring(2, 6);
}

function getFilesHash(files: Record<string, string> = {}) {
  return createHash("sha256")
    .update(JSON.stringify(files))
    .digest("hex")
    .substring(0, 16);
}

function getProjectRoot() {
  return resolve(dirname(fileURLToPath(import.meta.url)), "../../");
}

function getTestDirectoryBasePath(outsideProject: boolean = false) {
  return resolve(
    outsideProject
      ? tmpdir()
      : join(getProjectRoot(), "tmp"),
    eslintPluginBetterTailwindCSS.meta.name
  );
}

export function cleanUpTestDirectory(path?: string) {
  const outsideProjectBasePath = getTestDirectoryBasePath(true);
  const basePath = getTestDirectoryBasePath();

  if(path){
    const resolvedPath = resolve(path);
    if(!isAbsolute(resolvedPath) || !resolvedPath.startsWith(outsideProjectBasePath) && !resolvedPath.startsWith(basePath)){
      throw new Error(`Invalid path: ${path}`);
    }

    rmSync(path, { force: true, recursive: true });
  } else {
    rmSync(outsideProjectBasePath, { force: true, recursive: true });
    rmSync(basePath, { force: true, recursive: true });
  }

}
