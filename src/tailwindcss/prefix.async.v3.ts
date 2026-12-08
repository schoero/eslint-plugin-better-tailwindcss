import type { Prefix, Separator } from "./prefix.js";


export function getPrefix(tailwindContext: any): Prefix {
  return tailwindContext.tailwindConfig.prefix ?? "";
}

export function getSuffix(tailwindContext: any): string {
  return "";
}

export function getSeparator(tailwindContext: any): Separator {
  return tailwindContext.tailwindConfig.separator ?? ":";
}
