import { escapeForRegex } from "../async-utils/escape.js";
import { getCachedRegex } from "../async-utils/regex.js";
import { segment } from "../async-utils/segment.js";
import { getPrefix } from "./prefix.async.v4.js";

import type { AstNode } from "./conflicting-classes.async.v4.js";


export interface RedundantClass {
  className: string;
  coveredBy: string;
  /** Whether only the redundant class sets a CSS variable, which could affect classes outside of the class list. */
  setsVariable: boolean;
}

interface Declaration {
  important: boolean;
  /** The physical longhands the property sets, or could set depending on the text direction. */
  longhands: string[];
  path: string;
  property: string;
  value: string;
}

interface ClassStyles {
  className: string;
  declarations: Declaration[];
  /** Variables registered with `@property`, which are not inherited, and their initial value. */
  registeredVariables: Map<string, string | undefined>;
  variables: Declaration[];
}

// Classes that are overridden with a different value are not redundant but conflicting, see `no-conflicting-classes`.
export function getRedundantClasses(tailwindContext: any, classes: string[], logicalToPhysical: boolean | undefined): RedundantClass[] {
  const classOrder: [className: string, order: bigint | null][] = tailwindContext.getClassOrder([...new Set(classes)]);

  // sorted by precedence, the last class wins
  const remaining = classOrder
    .filter((entry): entry is [string, bigint] => entry[1] !== null)
    .sort(([, orderA], [, orderB]) => orderA < orderB ? -1 : 1)
    .map(([className]) => getClassStyles(tailwindContext, className));

  const redundantClasses: RedundantClass[] = [];

  // tailwind sorts the more specific utilities last, start with them to keep the shorthands
  for(const target of [...remaining].reverse()){
    const cover = remaining.find(candidate => candidate !== target && isCovered(tailwindContext, target, candidate, remaining, logicalToPhysical));

    if(!cover){
      continue;
    }

    remaining.splice(remaining.indexOf(target), 1);

    redundantClasses.push({
      className: target.className,
      coveredBy: cover.className,
      setsVariable: target.variables.some(variable => !setsSameVariable(cover, variable))
    });
  }

  return redundantClasses;
}

function isCovered(tailwindContext: any, target: ClassStyles, cover: ClassStyles, classes: ClassStyles[], logicalToPhysical: boolean | undefined): boolean {
  if(target.declarations.length === 0){
    return false;
  }

  const others = classes.filter(other => other !== target && other !== cover);
  const [start, end] = [classes.indexOf(target), classes.indexOf(cover)].sort((a, b) => a - b);
  const classesInBetween = classes.slice(start + 1, end);

  const registeredVariables = new Map([...target.registeredVariables, ...cover.registeredVariables]);

  const areVariablesUnused = target.variables.every(variable => {
    const { property } = variable;

    if(setsSameVariable(cover, variable)){
      return true;
    }

    return registeredVariables.has(property) &&
      others.every(other => !usesVariable(other, property)) &&
      cover.variables.every(coverVariable => !readsVariable(coverVariable, property)) &&
      cover.declarations.every(declaration => {
        return !readsVariable(declaration, property) || target.declarations.some(targetDeclaration => {
          return targetDeclaration.path === declaration.path && targetDeclaration.property === declaration.property;
        });
      });
  });

  if(!areVariablesUnused){
    return false;
  }

  const themePrefix = `--${getPrefix(tailwindContext)}-`;

  const resolveValue = ({ path, value }: Declaration, variables: Declaration[]) => resolveVariables(value, name => {
    if(others.some(other => other.variables.some(({ property }) => property === name))){
      return;
    }

    const variable = variables.findLast(({ property }) => property === name);

    if(variable){
      return variable.path === path ? variable.value : undefined;
    }

    if(registeredVariables.has(name)){
      return registeredVariables.get(name) ?? null;
    }
  });

  return target.declarations.every(targetDeclaration => targetDeclaration.longhands.every(longhand => {
    const coverDeclaration = cover.declarations.findLast(({ longhands, path }) => {
      return path === targetDeclaration.path && longhands.includes(longhand);
    });

    if(coverDeclaration?.important !== targetDeclaration.important){
      return false;
    }

    if(coverDeclaration.property !== targetDeclaration.property){
      if(isDirectionDependent(coverDeclaration)){
        return false;
      }

      if(!logicalToPhysical && isLogical(coverDeclaration) !== isLogical(targetDeclaration)){
        return false;
      }
    }

    if(classesInBetween.some(({ declarations }) => declarations.some(({ longhands }) => longhands.includes(longhand)))){
      return false;
    }

    const targetValue = resolveValue(targetDeclaration, [...cover.variables, ...target.variables]);
    const coverValue = resolveValue(coverDeclaration, cover.variables);

    // Different theme variables can have the same value by default but can be overridden independently, e.g. in `.dark`.
    // Only a value without variables can be compared to the value of a theme variable.
    return targetValue === coverValue || targetValue === resolveVariables(coverValue, name => {
      return tailwindContext.resolveThemeValue(name.replace(themePrefix, "--"));
    });
  }));
}

function getClassStyles(tailwindContext: any, className: string): ClassStyles {
  const styles: ClassStyles = { className, declarations: [], registeredVariables: new Map(), variables: [] };

  const collect = (nodes: AstNode[], path: string) => {
    for(const node of nodes){
      if(node.kind === "declaration"){
        if(node.value === undefined || node.property === "--tw-sort"){
          continue;
        }

        const longhands = getLonghands(node.property);

        (node.property.startsWith("--") ? styles.variables : styles.declarations).push({
          important: node.important,
          longhands,
          path,
          property: node.property,
          // the values of a shorthand like `padding: 1px 2px` are only the same in the same shorthand
          value: longhands.length > 1 && segment(node.value, " ").length > 1 ? `${node.property}: ${node.value}` : node.value
        });
      } else if(node.kind === "at-rule" && node.name === "@property"){
        const descriptors = node.nodes.filter(descriptor => descriptor.kind === "declaration");

        if(descriptors.some(({ property, value }) => property === "inherits" && value === "false")){
          styles.registeredVariables.set(node.params, descriptors.find(({ property }) => property === "initial-value")?.value);
        }
      } else if(node.kind === "at-rule"){
        collect(node.nodes, `${path}${node.name} ${node.params};`);
      } else if(node.kind === "rule"){
        collect(node.nodes, `${path}${node.selector};`);
      } else if(node.kind !== "comment"){
        collect(node.nodes, path);
      }
    }
  };

  for(const candidate of tailwindContext.parseCandidate(className)){
    for(const { node } of tailwindContext.compileAstNodes(candidate)){
      collect(node.nodes, "");
    }
  }

  return styles;
}

function setsSameVariable({ variables }: ClassStyles, { path, property, value }: Declaration): boolean {
  return variables.some(variable => variable.path === path && variable.property === property && variable.value === value);
}

function usesVariable({ declarations, variables }: ClassStyles, name: string): boolean {
  return variables.some(({ property }) => property === name) ||
    [...declarations, ...variables].some(declaration => readsVariable(declaration, name));
}

function readsVariable({ value }: Declaration, name: string): boolean {
  return getCachedRegex(`var\\(${escapeForRegex(name)}(?![\\w-])`).test(value);
}

/**
 * Replaces the variables in a value.
 *
 * @param value The value to resolve.
 * @param getValue Returns the value of a variable, `null` if it is not set, or `undefined` to keep the variable.
 * @param seen The variables that are already being resolved.
 * @returns The value with the known variables replaced.
 */
function resolveVariables(value: string, getValue: (name: string) => string | null | undefined, seen: string[] = []): string {
  return value.replaceAll(
    /var\((?<name>--[\w-]+)(?:,\s*(?<fallback>(?:[^()]|\((?:[^()]|\([^()]*\))*\))*))?\)/g,
    (variable: string, name: string, fallback: string | undefined) => {
      const variableValue = seen.includes(name) ? undefined : getValue(name);
      const resolvedValue = variableValue === null ? fallback : variableValue;

      return resolvedValue === undefined
        ? variable
        : resolveVariables(resolvedValue, getValue, [...seen, name]);
    }
  );
}

const LONGHANDS = new Map([
  ["border-end-end-radius", ["border-bottom-left-radius", "border-bottom-right-radius"]],
  ["border-end-start-radius", ["border-bottom-left-radius", "border-bottom-right-radius"]],
  ["border-radius", ["border-top-left-radius", "border-top-right-radius", "border-bottom-left-radius", "border-bottom-right-radius"]],
  ["border-start-end-radius", ["border-top-left-radius", "border-top-right-radius"]],
  ["border-start-start-radius", ["border-top-left-radius", "border-top-right-radius"]],
  ["gap", ["row-gap", "column-gap"]],
  ["overflow", ["overflow-x", "overflow-y"]],
  ["overscroll-behavior", ["overscroll-behavior-x", "overscroll-behavior-y"]]
]);

function getLonghands(property: string): string[] {
  const { axis, box, suffix = "" } = (
    /^(?<box>inset|(?:scroll-)?(?:margin|padding))(?:-(?<axis>block|inline)(?:-start|-end)?)?$/.exec(property) ??
    /^(?<box>border)(?:-(?<axis>block|inline)(?:-start|-end)?)?(?<suffix>-(?:color|style|width))$/.exec(property)
  )?.groups ?? {};

  if(!box){
    return LONGHANDS.get(property) ?? [property];
  }

  return [
    ...axis === "inline" ? [] : ["top", "bottom"],
    ...axis === "block" ? [] : ["left", "right"]
  ].map(side => box === "inset" ? side : `${box}-${side}${suffix}`);
}

function isDirectionDependent({ longhands, property }: Declaration): boolean {
  return longhands.length > 1 && /-(?:start|end)(?:-|$)/.test(property);
}

function isLogical({ longhands, property }: Declaration): boolean {
  return longhands.length > 1 && /-(?:block|inline|start|end)(?:-|$)/.test(property);
}
