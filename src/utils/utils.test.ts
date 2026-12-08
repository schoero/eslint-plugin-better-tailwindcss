import { describe, expect, it } from "vitest";

import { isClassIgnored, matchesName } from "better-tailwindcss:utils/utils.js";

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

describe("isClassIgnored", () => {

  it("should match the full class name", () => {
    expect(isClassIgnored([/^hover:my-class$/], "hover:my-class", ":")).toBe(true);
  });

  it("should match the class name without its variants", () => {
    expect(isClassIgnored([/^my-class$/], "my-class", ":")).toBe(true);
    expect(isClassIgnored([/^my-class$/], "hover:my-class", ":")).toBe(true);
    expect(isClassIgnored([/^my-class$/], "hover_my-class", "_")).toBe(true);
    expect(isClassIgnored([/^\[color:red\]$/], "lg:[&:hover]:[color:red]", ":")).toBe(true);
  });

  it("should not match other classes", () => {
    expect(isClassIgnored([/^my-class$/], "hover:other-class", ":")).toBe(false);
    expect(isClassIgnored([], "my-class", ":")).toBe(false);
  });

  it("should only validate the variants when the full class name does not match", () => {
    expect(isClassIgnored([/my-class/], "hover:my-class", ":", () => false)).toBe(true);
    expect(isClassIgnored([/^my-class$/], "hover:my-class", ":", () => false)).toBe(false);
  });

});
