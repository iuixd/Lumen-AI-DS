"use strict";

/** `shadow-[var(--shadow-x)]`, also after a variant, but not `drop-shadow-[...]`. */
const INVISIBLE = /(?<![\w-])shadow-\[(?=var\(--shadow-)/g;

/**
 * Tailwind reads a bare variable in `shadow-[...]` as a shadow color, so the
 * class compiles but draws nothing. `shadow:` tells it what the value is.
 *
 * @type {import("eslint").Rule.RuleModule}
 */
module.exports = {
  meta: {
    type: "problem",
    docs: { description: "Report a shadow class that draws no shadow." },
    fixable: "code",
    messages: {
      invisible:
        "Tailwind reads this variable as a color, so no shadow is drawn. Write `shadow-[shadow:var(--shadow-...)]`."
    },
    schema: []
  },
  create(context) {
    const check = (node) => {
      const text = context.sourceCode.getText(node);
      for (const { index } of text.matchAll(INVISIBLE)) {
        const start = node.range[0] + index;
        const end = start + "shadow-[".length;
        context.report({
          node,
          loc: {
            start: context.sourceCode.getLocFromIndex(start),
            end: context.sourceCode.getLocFromIndex(end)
          },
          messageId: "invisible",
          fix: (fixer) => fixer.insertTextAfterRange([start, end], "shadow:")
        });
      }
    };
    return {
      Literal: (node) => typeof node.value === "string" && check(node),
      TemplateElement: check
    };
  }
};
