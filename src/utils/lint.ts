import { splitClasses, splitWhitespaces } from "better-tailwindcss:utils/utils.js";

import type { Literal } from "better-tailwindcss:types/ast.js";
import type { Warning } from "better-tailwindcss:types/async.js";
import type { Context } from "better-tailwindcss:types/rule.js";


type RemoveNeverProperties<ObjectType extends Record<string, any>> = {
  [Key in keyof ObjectType as ObjectType[Key] extends never ? never : Key]: ObjectType[Key]
};

export function lintClasses<
  const Ctx extends Context
>(
  ctx: Ctx,
  literal: Literal,
  report: (className: string, index: number, classes: string[], fixedClasses: string[]) =>
      | ((
        Parameters<Ctx["report"]>[0] extends infer DataAndId
          ? (
            DataAndId extends Record<"data" | "id", any>
              ? {
                data: DataAndId["data"];
                id: DataAndId["id"];
                fix?: string;
                group?: string[];
                message?: undefined;
                warnings?: (Warning | undefined)[];
              }
              : never
          )
          : never
      ) extends infer Result extends Record<string, any>
        ? {
          [Key in keyof Result as Result[Key] extends never ? never : Key]: Result[Key]
        }
        : never
      )
      | false
      | undefined
      | {
        message: string;
        fix?: string;
        group?: string[];
        warnings?: (Warning | undefined)[];
      }
): void {

  const classChunks = splitClasses(literal.content);
  const whitespaceChunks = splitWhitespaces(literal.content);

  const startsWithWhitespace = whitespaceChunks.length > 0 && whitespaceChunks[0] !== "";

  const fixedClasses = [...classChunks];

  const fixes: { className: string; range: [number, number]; text: string; }[] = [];
  const reports: (() => void)[] = [];

  for(let classIndex = 0, stringIndex = 0; classIndex < classChunks.length; classIndex++){

    const className = classChunks[classIndex];

    if(startsWithWhitespace){
      stringIndex += whitespaceChunks[classIndex].length;
    }

    const startIndex = stringIndex;
    const endIndex = stringIndex + className.length;

    stringIndex = endIndex;

    if(!startsWithWhitespace){
      stringIndex += whitespaceChunks[classIndex + 1].length;
    }

    const result = report(className, classIndex, classChunks, fixedClasses);

    if(result === undefined || result === false){
      continue;
    }

    const [literalStart] = literal.range;

    const range: [number, number] = [
      literalStart + startIndex + (literal.openingQuote?.length ?? 0) + (literal.closingBraces?.length ?? 0),
      literalStart + endIndex + (literal.openingQuote?.length ?? 0) + (literal.closingBraces?.length ?? 0)
    ];

    const { fix, group } = result;

    if(fix !== undefined){
      fixedClasses[classIndex] = fix;
      fixes.push({ className, range, text: fix });
    }

    reports.push(() => ctx.report({
      message: `Expected ${className} to be ${fix ?? ""}.`,
      range,
      ..."warnings" in result && { warnings: result.warnings },
      ..."data" in result && { data: result.data },
      ..."message" in result && { id: undefined, message: result.message },
      ..."id" in result && { id: result.id, message: undefined },
      // ESLint skips a fix that touches another one. If every class of a group had its own fix, some of them could be
      // skipped and the remaining ones would leave the group half fixed.
      ...fix !== undefined && { fix: group ? fixes.filter(({ className }) => group.includes(className)) : fix }
    }));

  }

  // a group can contain classes that come later in the literal
  reports.forEach(report => report());

}
