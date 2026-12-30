import { describe, expect, it } from "vitest";

import { getWhitespace, isClassIgnored, matchesName } from "better-tailwindcss:utils/utils.js";

import { escapeForRegex } from "../async-utils/escape";


describe("matchesName", () => {
  it("should match name", () => {
    expect(matchesName("class", "class")).toBe(true);
    expect(matchesName("data-attribute", "data-attribute")).toBe(true);
    expect(matchesName("custom_variable", "custom_variable")).toBe(true);
  });

  it("should not match partial matches", () => {
    expect(matchesName("class", "className")).toBe(false);
  });

  it("should match by regex", () => {
    expect(matchesName("class.*", "className")).toBe(true);
    expect(matchesName("class$", "class$")).toBe(false);
    expect(matchesName("class\\$", "class$")).toBe(true);
  });
});

describe("escapeForRegex", () => {
  it("should escape an user provided string to be used in a regular expression", () => {
    expect(escapeForRegex(".*")).toBe("\\.\\*");
    expect(escapeForRegex("hello?")).toBe("hello\\?");
    expect(escapeForRegex("[abc]")).toBe("\\[abc\\]");
    expect(escapeForRegex("a+b*c")).toBe("a\\+b\\*c");
    expect(escapeForRegex("class$")).toBe("class\\$");
  });
});

describe("getWhitespace", () => {

  it("should return the same whitespace as the \\s regex", () => {
    const inputs = ["", "   ", "a", " a ", "\n\t a b \u00A0\r\n", "\u2028a\uFEFF", "a  \n  b"];

    for(const input of inputs){
      expect(getWhitespace(input)).toEqual({
        leadingWhitespace: input.match(/^\s*/)?.[0],
        trailingWhitespace: input.match(/\s*$/)?.[0]
      });
    }
  });

});

describe("isClassIgnored", () => {

  const v3 = { version: { major: 3, minor: 4, patch: 0 } };
  const v4 = { version: { major: 4, minor: 0, patch: 0 } };

  const unprefixed = { prefix: "", separator: ":" };
  const prefixed = { prefix: "tw", separator: ":" };

  it("should match the full class name", () => {
    expect(isClassIgnored(v4, [/^my-class$/], "my-class", unprefixed)).toBe(true);
    expect(isClassIgnored(v4, [/^hover:my-class$/], "hover:my-class", unprefixed)).toBe(true);
  });

  it("should match the class name without its variants", () => {
    expect(isClassIgnored(v4, [/^my-class$/], "hover:my-class", unprefixed)).toBe(true);
    expect(isClassIgnored(v4, [/^\[color:red\]$/], "lg:[&:hover]:[color:red]", unprefixed)).toBe(true);
    expect(isClassIgnored(v4, [/^tw:my-class$/], "tw:hover:my-class", prefixed)).toBe(true);
  });

  it("should keep the tailwindcss 3 prefix as part of the utility", () => {
    expect(isClassIgnored(v3, [/^tw-my-class$/], "hover_tw-my-class", { prefix: "tw-", separator: "_" })).toBe(true);
    expect(isClassIgnored(v3, [/^my-class$/], "hover_tw-my-class", { prefix: "tw-", separator: "_" })).toBe(false);
    expect(isClassIgnored(v3, [/^my-class$/], "tw:my-class", prefixed)).toBe(true);
  });

  it("should not match other classes", () => {
    expect(isClassIgnored(v4, [/^other-class$/], "hover:my-class", unprefixed)).toBe(false);
    expect(isClassIgnored(v4, [/^my-class$/], "tw:my-class", prefixed)).toBe(false);
    expect(isClassIgnored(v4, [/^my-class$/], "tw:hover:my-class", prefixed)).toBe(false);
    expect(isClassIgnored(v4, [/^tw:my-class$/], "hover:my-class", prefixed)).toBe(false);
    expect(isClassIgnored(v4, [/^(?!tw:)/], "tw:hover:my-class", prefixed)).toBe(false);
    expect(isClassIgnored(v4, [], "my-class", unprefixed)).toBe(false);
  });

  it("should only validate the variants when the full class name does not match", () => {
    expect(isClassIgnored(v4, [/my-class/], "hover:my-class", unprefixed, () => false)).toBe(true);
    expect(isClassIgnored(v4, [/^my-class$/], "hover:my-class", unprefixed, () => false)).toBe(false);
  });

  it("should validate the variants including the prefix", () => {
    expect(isClassIgnored(v4, [/^tw:my-class$/], "tw:hover:my-class", prefixed, variants => variants === "tw:hover:")).toBe(true);
  });

});
