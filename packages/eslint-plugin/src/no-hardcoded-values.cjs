"use strict";

const path = require("node:path");
const { advise } = require("./advice.cjs");
const { COLOR_PROPERTY, classifyClass, classifyProperty, numberToCss } = require("./classify.cjs");
const { messages } = require("./message.cjs");
const { loadTokens } = require("./tokens.cjs");
const { DYNAMIC, NAMED_COLORS, display, rawColors } = require("./values.cjs");

const DEFAULT_GAP_HELP =
  "Do not use a near value as if it were equal: report the missing token to the design system.";
const CLASS_HELPERS = new Set(["cn", "cva", "clsx", "cx", "tv", "twMerge", "twJoin"]);
const CLASS_NAME = /class(?:name)?s?$/i;
const STYLE_NAME = /style$/i;
const COLOR_ATTRIBUTE = /^(?:fill|stroke|color|stopColor|floodColor|lightingColor)$/;
/** `href="#add"` is a link, not a color. */
const REFERENCE = /^(?:href|xlinkHref|id|htmlFor|hash|to|key|path)$/;
/** English words that are also classes. They count only in a list of classes. */
const AMBIGUOUS = /^(?:shadow)$/;
const CLASS_SHAPE = /^[!a-z0-9@*&\-[][^"'`,;]*$/;
const WHOLE_COLOR =
  /^(?:#(?=[a-f]*\d|[0-9a-f]{8}$)(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|(?:rgb|hsl)a?\(.*\))$/i;

const nameOf = (node) =>
  node?.type === "Identifier" || node?.type === "JSXIdentifier"
    ? node.name
    : node?.type === "Literal"
      ? String(node.value)
      : node?.type === "MemberExpression"
        ? nameOf(node.property)
        : undefined;

const isWrapper = (node) =>
  /^(?:TSAsExpression|TSSatisfiesExpression|TSNonNullExpression|JSXExpressionContainer|ConditionalExpression|LogicalExpression|ChainExpression)$/.test(
    node.type
  );

/** The text of a string, with DYNAMIC for each `${...}`. */
const textOf = (node) =>
  node.type === "TemplateLiteral"
    ? node.quasis.map(({ value }) => value.cooked ?? value.raw).join(DYNAMIC)
    : typeof node.value === "string"
      ? node.value
      : undefined;

/** @type {import("eslint").Rule.RuleModule} */
module.exports = {
  meta: {
    type: "problem",
    docs: { description: "Report hardcoded design values and name the matching Lumen token." },
    messages,
    schema: [
      {
        type: "object",
        properties: {
          tokenMap: { type: "string" },
          gapHelp: { type: "string" }
        },
        additionalProperties: false
      }
    ]
  },
  create(context) {
    const { tokenMap, gapHelp = DEFAULT_GAP_HELP } = context.options[0] ?? {};
    const tokens = loadTokens(
      path.resolve(context.cwd, tokenMap ?? "node_modules/@lumen/tokens/dist/token-map.json")
    );
    const { sourceCode } = context;
    /** Nodes that a style object already covered. */
    const done = new Set();

    const report = (node, findings) => {
      for (const finding of findings) {
        context.report({
          node,
          messageId: finding.category,
          data: {
            value: display(finding.value.trim()),
            advice: advise(finding, tokens, gapHelp)
          }
        });
      }
    };

    /** Checks the values of a style object, also inside conditions and spreads. */
    const checkStyle = (node, property) => {
      if (!node) return;
      switch (node.type) {
        case "ObjectExpression":
          for (const item of node.properties) {
            if (item.type === "SpreadElement") checkStyle(item.argument);
            else checkStyle(item.value, item.computed ? textOf(item.key) : nameOf(item.key));
          }
          return;
        case "ConditionalExpression":
          checkStyle(node.consequent, property);
          checkStyle(node.alternate, property);
          return;
        case "LogicalExpression":
          checkStyle(node.left, property);
          checkStyle(node.right, property);
          return;
        case "TSAsExpression":
        case "TSSatisfiesExpression":
        case "TSNonNullExpression":
          checkStyle(node.expression, property);
          return;
        case "UnaryExpression":
          if (property && node.operator === "-" && typeof node.argument.value === "number")
            report(node, classifyProperty(property, numberToCss(property, -node.argument.value)));
          return;
        case "Identifier": {
          // `style={panel}`: check where `panel` is written, once.
          if (property) return;
          let scope = sourceCode.getScope(node);
          while (scope && !scope.set.has(node.name)) scope = scope.upper;
          const init = scope?.set.get(node.name)?.defs[0]?.node.init;
          if (init && !done.has(init)) {
            done.add(init);
            checkStyle(init);
          }
          return;
        }
        case "Literal":
        case "TemplateLiteral": {
          if (!property || done.has(node)) return;
          done.add(node);
          const value =
            typeof node.value === "number" ? numberToCss(property, node.value) : textOf(node);
          if (value !== undefined) report(node, classifyProperty(property, value));
        }
      }
    };

    /** Where a string is used: the nearest attribute, helper call, property, or variable. */
    const usageOf = (node) => {
      let isClass = false;
      let key;
      for (let child = node, parent = node.parent; parent; child = parent, parent = parent.parent) {
        if (parent.type === "JSXAttribute") {
          const name = nameOf(parent.name);
          return { isClass: isClass || CLASS_NAME.test(name), key: key ?? name };
        }
        if (parent.type === "CallExpression" && parent.callee !== child) {
          return { isClass: isClass || CLASS_HELPERS.has(nameOf(parent.callee)), key };
        }
        if (parent.type === "Property" && parent.value === child && key === undefined) {
          key = nameOf(parent.key);
          if (CLASS_NAME.test(key ?? "")) isClass = true;
        }
        if (parent.type === "VariableDeclarator") {
          key ??= nameOf(parent.id);
          return { isClass: isClass || CLASS_NAME.test(nameOf(parent.id) ?? ""), key };
        }
        if (/Function|Statement$|^Program$/.test(parent.type)) return { isClass, key };
        if (
          !isWrapper(parent) &&
          !/^(?:Property|ObjectExpression|ArrayExpression|TemplateLiteral)$/.test(parent.type)
        )
          return { isClass, key };
      }
      return { isClass, key };
    };

    const checkText = (node) => {
      if (done.has(node)) return;
      const text = textOf(node);
      if (!text) return;
      if (/^(?:Import|Export|TSLiteralType|TSExternalModule)/.test(node.parent.type)) return;
      const { isClass, key = "" } = usageOf(node);
      const trimmed = text.trim();

      if (!isClass && !REFERENCE.test(key)) {
        const isColorName =
          NAMED_COLORS.has(trimmed.toLowerCase()) &&
          node.parent.type === "JSXAttribute" &&
          COLOR_ATTRIBUTE.test(key);
        if (
          isColorName ||
          WHOLE_COLOR.test(trimmed) ||
          (COLOR_PROPERTY.test(key) && /^#[0-9a-f]{3,8}$/i.test(trimmed))
        ) {
          const colors = isColorName ? [trimmed] : rawColors(trimmed);
          done.add(node);
          report(
            node,
            colors.map((color) => ({ category: "color", value: color, literals: [color] }))
          );
          return;
        }
      }

      const names = trimmed.split(/\s+/);
      const isList =
        isClass ||
        (names.length > 1 &&
          names.every((name) => CLASS_SHAPE.test(name)) &&
          names.some((name) => /[[:]|-\d/.test(name)));
      for (const name of names) {
        if (!isClass && !CLASS_SHAPE.test(name)) continue;
        if (!isList && AMBIGUOUS.test(name)) continue;
        report(node, classifyClass(name, tokens));
      }
    };

    return {
      JSXAttribute(node) {
        if (
          STYLE_NAME.test(nameOf(node.name) ?? "") &&
          node.value?.type === "JSXExpressionContainer"
        )
          checkStyle(node.value.expression);
      },
      VariableDeclarator(node) {
        const type = node.id.typeAnnotation;
        if (
          type &&
          /\bCSSProperties\b/.test(sourceCode.getText(type)) &&
          node.init &&
          !done.has(node.init)
        ) {
          done.add(node.init);
          checkStyle(node.init);
        }
      },
      ":matches(TSAsExpression, TSSatisfiesExpression)"(node) {
        if (/\bCSSProperties\b/.test(sourceCode.getText(node.typeAnnotation)))
          checkStyle(node.expression);
      },
      // On the way out, so a style object is checked before its strings.
      "Literal:exit": checkText,
      "TemplateLiteral:exit": checkText
    };
  }
};
