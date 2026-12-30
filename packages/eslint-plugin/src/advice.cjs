"use strict";

const { DYNAMIC, display } = require("./values.cjs");
const { normalize } = require("./tokens.cjs");

const SHOWN = 3;

/** Which tokens can replace a value of this category. */
const ACCEPTS = {
  color: ({ category }) => category === "color",
  "font-size": ({ category, name }) => category === "typography" && name.endsWith("-size"),
  "line-height": ({ category, name }) => category === "typography" && name.endsWith("-line-height"),
  "letter-spacing": ({ category, name }) =>
    category === "typography" && name.endsWith("-letter-spacing"),
  spacing: ({ category }) => category === "spacing",
  inset: ({ category }) => category === "spacing",
  radius: ({ category }) => category === "radius",
  shadow: ({ category }) => category === "shadow",
  motion: ({ category, name }) =>
    category === "motion" && /^--(?:duration|easing)-(?!stagger-)/.test(name)
};

/** A raw palette step, such as `--color-red-500` or `--color-neutral-white-a40`. */
const PALETTE_TOKEN = /-(?:\d+|white|black|transparent)(?:-a\d+)?$/;
/** Meaning that is not tied to one component. Component tokens come last. */
const GENERAL_COLOR = /^--color-(?:text|background|surface|border|icon|brand|status|overlay)-/;
/** General text styles come before those of one component. */
const GENERAL_TEXT = /^--text-(?:display|headline|title|body|label|caption|button|code)-/;
const COLOR_ROLES = {
  text: /text|icon/,
  fill: /icon|text/,
  stroke: /icon|border/,
  border: /border/,
  ring: /border|focus|ring/,
  outline: /border|focus/,
  bg: /bg|background|surface/
};

/** Lower is better: general meaning, then the raw palette, then tokens of one component. */
function rank(token, { category, utility }) {
  let points = token.name.split("-").length / 100;
  if (token.varies) points += 10;
  if (category === "color") {
    if (PALETTE_TOKEN.test(token.name)) points += 2;
    else if (!GENERAL_COLOR.test(token.name)) points += 3;
    const role = COLOR_ROLES[utility?.split("-")[0]];
    if (role && !role.test(token.name)) points += 1;
  }
  if (/^(?:font-size|line-height)$/.test(category) && !GENERAL_TEXT.test(token.name)) points += 1;
  if (/^(?:spacing|inset)$/.test(category) && token.name.includes("-layout-")) points += 1;
  return points;
}

function suggestion(token, { category, utility, negative, whole }) {
  if (!utility || !whole) return `var(${token.name})`;
  if (category === "color" && token.key) return `${utility}-${token.key}`;
  if ((category === "font-size" || category === "line-height") && token.key)
    return `text-${token.key}`;
  if (category === "radius" && token.key) return `${utility}-${token.key}`;
  // Tailwind reads a bare variable here as a shadow color, and draws nothing.
  if (utility === "shadow") return `shadow-[shadow:var(${token.name})]`;
  return `${negative ? "-" : ""}${utility}-[var(${token.name})]`;
}

const HINTS = {
  "font-size": "Use a Lumen typography class, which also sets the line height.",
  "line-height": "Use a Lumen typography class, which also sets the font size."
};

/** One or more short sentences: the exact tokens, or that there is none. */
function advise(finding, tokens, gapHelp) {
  const { category, literals, value } = finding;
  const parts = [];
  if (finding.core) parts.push("This is Tailwind's own value, not a Lumen token.");
  const unique = [...new Set(literals)];
  let isGap = unique.length === 0;
  for (const literal of unique) {
    if (literal.includes(DYNAMIC)) {
      parts.push("It is built at runtime: pass a token instead of a number with a unit.");
      continue;
    }
    // `-7px` can use the token for 7px, subtracted.
    const isNegative = literal.startsWith("-");
    const all = tokens
      .find(isNegative ? literal.slice(1) : literal, ACCEPTS[category])
      .sort((a, b) => rank(a, finding) - rank(b, finding) || a.name.localeCompare(b.name));
    const whole = finding.core || normalize(literal) === normalize(value);
    const context = { ...finding, whole, negative: Boolean(finding.negative) !== isNegative };
    const exact = all.filter(({ varies }) => !varies);
    const names = [...new Set(exact.map((token) => suggestion(token, context)))];
    const of = whole ? "" : ` for ${display(literal)}`;
    if (names.length) {
      if (HINTS[category]) parts.push(HINTS[category]);
      const more = names.length > SHOWN ? `, and ${names.length - SHOWN} more` : "";
      parts.push(
        `Exact ${names.length === 1 ? "match" : "matches"}${of}: ${names.slice(0, SHOWN).join(", ")}${more}.`
      );
    } else if (all.length) {
      parts.push(
        `No token has this value in every theme and screen size${of}. ${suggestion(all[0], context)} has it only in the light theme or on one screen size: use it only if the value should change.`
      );
    } else {
      isGap = true;
      parts.push(`No Lumen token matches exactly${of}.`);
    }
  }
  if (unique.length === 0) parts.push("No exact match is known.");
  if (isGap) parts.push(gapHelp);
  return parts.join(" ");
}

module.exports = { advise };
