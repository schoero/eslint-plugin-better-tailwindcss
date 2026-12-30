import { boolean, description, optional, pipe, strictObject } from "valibot";

import { createRule } from "better-tailwindcss:utils/rule.js";
import { splitClasses, splitWhitespaces } from "better-tailwindcss:utils/utils.js";

import type { Literal } from "better-tailwindcss:types/ast.js";
import type { Context } from "better-tailwindcss:types/rule.js";


export const noUnnecessaryWhitespace = createRule({
  autofix: true,
  category: "stylistic",
  description: "Disallow unnecessary whitespace between Tailwind CSS classes.",
  docs: "https://github.com/schoero/eslint-plugin-better-tailwindcss/blob/main/docs/rules/no-unnecessary-whitespace.md",
  name: "no-unnecessary-whitespace",
  recommended: true,

  messages: {
    unnecessary: "Unnecessary whitespace."
  },

  schema: strictObject({
    allowMultiline: optional(pipe(
      boolean(),
      description("Allow multi-line class declarations. If this option is disabled, template literal strings will be collapsed into a single line string wherever possible. Must be set to `true` when used in combination with [better-tailwindcss/enforce-consistent-line-wrapping](./enforce-consistent-line-wrapping.md).")
    ), true)
  }),

  lintLiterals: (ctx, literals) => lintLiterals(ctx, literals)
});

function lintLiterals(ctx: Context<typeof noUnnecessaryWhitespace>, literals: Literal[]) {

  const { allowMultiline } = ctx.options;

  for(const literal of literals){

    const classChunks = splitClasses(literal.content);
    const whitespaceChunks = splitWhitespaces(literal.content);

    for(let whitespaceIndex = 0, stringIndex = 0; whitespaceIndex < whitespaceChunks.length; whitespaceIndex++){

      const isFirstChunk = whitespaceIndex === 0;
      const isLastChunk = whitespaceIndex === whitespaceChunks.length - 1;

      const startIndex = stringIndex + (literal.openingQuote?.length || 0) + (literal.closingBraces?.length || 0);

      const whitespace = whitespaceChunks[whitespaceIndex];

      stringIndex += whitespace.length;

      const endIndex = startIndex + whitespace.length;

      const className = classChunks[whitespaceIndex] ?? "";

      stringIndex += className.length;

      const [literalStart] = literal.range;

      const keepLeadingWhitespace = isLeadingWhitespaceNecessary(literal);
      const keepTrailingWhitespace = isTrailingWhitespaceNecessary(literal);

      if(classChunks.length === 0 && !literal.closingBraces && !literal.openingBraces){
        if(keepLeadingWhitespace || keepTrailingWhitespace){
          if(whitespace.length <= 1){
            continue;
          }

          ctx.report({
            fix: " ",
            id: "unnecessary",
            range: [
              literalStart + startIndex,
              literalStart + endIndex
            ]
          });
          continue;
        }

        if(whitespace === ""){
          continue;
        }

        ctx.report({
          fix: "",
          id: "unnecessary",
          range: [
            literalStart + startIndex,
            literalStart + endIndex
          ]
        });
        continue;
      }

      // trailing whitespace before multiline string
      if(whitespace.includes("\n") && allowMultiline === true){
        const whitespaceWithoutLeadingSpaces = whitespace.replace(/^ +/, "");

        if(whitespace === whitespaceWithoutLeadingSpaces){
          continue;
        }

        ctx.report({
          fix: whitespaceWithoutLeadingSpaces,
          id: "unnecessary",
          range: [
            literalStart + startIndex,
            literalStart + endIndex
          ]
        });

        continue;
      }

      // whitespace between interpolated literals
      if(
        !isFirstChunk && !isLastChunk ||
        (
          literal.isInterpolated && literal.closingBraces && isFirstChunk && !isLastChunk ||
          literal.isInterpolated && literal.openingBraces && isLastChunk && !isFirstChunk ||
          literal.isInterpolated && literal.closingBraces && literal.openingBraces
        )
      ){
        if(whitespace.length <= 1){
          continue;
        }

        ctx.report({
          fix: " ",
          id: "unnecessary",
          range: [
            literalStart + startIndex,
            literalStart + endIndex
          ]
        });

        continue;
      }

      // leading or trailing whitespace
      if(isFirstChunk || isLastChunk){
        const hasLeftNeighbor = literal.closingBraces !== undefined || keepLeadingWhitespace;
        const hasRightNeighbor = literal.openingBraces !== undefined || keepTrailingWhitespace;

        const keepCurrentWhitespace = classChunks.length === 0
          ? hasLeftNeighbor && hasRightNeighbor
          : isFirstChunk && keepLeadingWhitespace || isLastChunk && keepTrailingWhitespace;

        if(keepCurrentWhitespace){
          if(whitespace.length <= 1){
            continue;
          }

          ctx.report({
            fix: " ",
            id: "unnecessary",
            range: [
              literalStart + startIndex,
              literalStart + endIndex
            ]
          });

          continue;
        }

        if(whitespace === ""){
          continue;
        }

        ctx.report({
          fix: "",
          id: "unnecessary",
          range: [
            literalStart + startIndex,
            literalStart + endIndex
          ]
        });

        continue;
      }
    }

  }

}

function isLeadingWhitespaceNecessary(literal: Literal): boolean {
  if(literal.hasDynamicLeftNeighbor){
    return true;
  }

  if(literal.leftLiterals === undefined){
    return false;
  }

  const requiresLeadingWhitespace = literal.leftLiterals.some(leftLiteral => {
    if(!leftLiteral.openingBraces){
      return true;
    }

    if(!leftLiteral.content.length){
      return isLeadingWhitespaceNecessary(leftLiteral);
    }

    if(leftLiteral.trailingWhitespace?.length){
      return false;
    }

    return true;
  });

  return requiresLeadingWhitespace;
}

function isTrailingWhitespaceNecessary(literal: Literal): boolean {
  if(literal.hasDynamicRightNeighbor){
    return true;
  }

  if(literal.rightLiterals === undefined){
    return false;
  }

  const requiresTrailingWhitespace = literal.rightLiterals.some(rightLiteral => {
    if(!rightLiteral.closingBraces){
      return true;
    }

    if(!rightLiteral.content.length){
      return isTrailingWhitespaceNecessary(rightLiteral);
    }

    if(rightLiteral.leadingWhitespace?.length){
      return false;
    }

    return true;
  });

  return requiresTrailingWhitespace;
}
