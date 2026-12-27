import {
  getLiteralsByESMatchers,
  getLiteralsByESTemplateLiteral,
  getStringLiteralByESStringLiteral,
  isESNode,
  isESSimpleStringLiteral,
  isESTemplateLiteral
} from "better-tailwindcss:parsers/es.js";
import { addAttribute, deduplicateLiterals, matchesName } from "better-tailwindcss:utils/utils.js";

import type { Rule } from "eslint";
import type { TemplateLiteral as ESTemplateLiteral } from "estree";
import type { JSXAttribute, BaseNode as JSXBaseNode, JSXExpressionContainer, JSXOpeningElement } from "estree-jsx";

import type { ESSimpleStringLiteral } from "better-tailwindcss:parsers/es.js";
import type { Literal } from "better-tailwindcss:types/ast.js";
import type { AttributeSelector } from "better-tailwindcss:types/rule.js";


export function getLiteralsByJSXAttribute(ctx: Rule.RuleContext, attribute: JSXAttribute, selectors: AttributeSelector[]): Literal[] {

  const name = getAttributeName(attribute);
  const value = attribute.value;

  const literals = selectors.reduce<Literal[]>((literals, selector) => {
    if(!value){ return literals; }

    if(typeof name !== "string"){
      return literals;
    }

    if(!matchesName(selector.name.toLowerCase(), name.toLowerCase())){ return literals; }

    if(!selector.match){
      literals.push(...getLiteralsByJSXAttributeValue(ctx, value));
      return literals;
    }

    literals.push(...getLiteralsByESMatchers(ctx, value, selector.match));

    return literals;
  }, []);

  return literals
    .filter(deduplicateLiterals)
    .map(addAttribute(name));
}

export function getAttributesByJSXElement(ctx: Rule.RuleContext, node: JSXOpeningElement): JSXAttribute[] {
  return node.attributes.reduce<JSXAttribute[]>((acc, attribute) => {
    if(isJSXAttribute(attribute)){
      acc.push(attribute);
    }
    return acc;
  }, []);
}

function getAttributeName(attribute: JSXAttribute): string | undefined {
  if(attribute.name.type === "JSXIdentifier"){
    return attribute.name.name;
  }
  if(attribute.name.type === "JSXNamespacedName"){
    return `${attribute.name.namespace.name}:${attribute.name.name.name}`;
  }
}

function getLiteralsByJSXAttributeValue(ctx: Rule.RuleContext, value: JSXAttribute["value"]): Literal[] {

  if(!value){ return []; }

  if(isESSimpleStringLiteral(value)){
    const stringLiteral = getStringLiteralByESStringLiteral(ctx, value);

    if(stringLiteral){
      return [stringLiteral];
    }
  }

  if(isJSXExpressionContainerWithESSimpleStringLiteral(value)){
    const stringLiteral = getStringLiteralByESStringLiteral(ctx, value.expression);

    if(stringLiteral){
      return [stringLiteral];
    }
  }

  if(isJSXExpressionContainerWithESTemplateLiteral(value)){
    return getLiteralsByESTemplateLiteral(ctx, value.expression);
  }

  return [];

}

function isJSXExpressionContainerWithESSimpleStringLiteral(node: JSXBaseNode): node is JSXExpressionContainer & { expression: ESSimpleStringLiteral; } {
  return node.type === "JSXExpressionContainer" && "expression" in node &&
    isESNode(node.expression) &&
    isESSimpleStringLiteral(node.expression);
}

function isJSXExpressionContainerWithESTemplateLiteral(node: JSXBaseNode): node is JSXExpressionContainer & { expression: ESTemplateLiteral; } {
  return node.type === "JSXExpressionContainer" && "expression" in node &&
    isESNode(node.expression) &&
    isESTemplateLiteral(node.expression);
}

function isJSXAttribute(node: JSXBaseNode): node is JSXAttribute {
  return node.type === "JSXAttribute";
}
