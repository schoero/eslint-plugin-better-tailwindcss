import { createProgram, getPreEmitDiagnostics, parseJsonConfigFileContent, readConfigFile, sys } from "typescript";
import { describe, expect, it } from "vitest";


const { config } = readConfigFile(`${import.meta.dirname}/tsconfig.json`, sys.readFile);
const { options } = parseJsonConfigFileContent(config, sys, import.meta.dirname);

// A separate program per file, because types resolved for one file are reused for the other and could hide the error there
function getErrorCodes(file: string) {
  const program = createProgram([`${import.meta.dirname}/${file}`], options);
  return getPreEmitDiagnostics(program).map(({ code }) => code);
}

describe("e2e/types", () => {
  describe("settings", () => {
    // #444
    it("should not report any errors for valid settings", () => {
      expect(getErrorCodes("valid.fixture.ts")).toEqual([]);
    });

    // #427
    it("should report an error for unknown properties", () => {
      expect(getErrorCodes("invalid.fixture.ts")).toEqual([
        2353
      ]);
    });
  });
});
