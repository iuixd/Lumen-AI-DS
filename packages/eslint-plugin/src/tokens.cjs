"use strict";

const { existsSync, readFileSync, statSync } = require("node:fs");

const { NUMBER } = require("./values.cjs");

const AMOUNT = new RegExp(`(?<![\\d.])(-?${NUMBER})(rem|px|ms|s)\\b`, "g");

const cache = new Map();

/** Reads a Lumen token map. An editor keeps ESLint running, so a rebuilt file is read again. */
function loadTokens(file) {
  if (!existsSync(file)) {
    throw new Error(
      `The Lumen token map is missing: ${file}. In the Lumen repository, run "pnpm build". ` +
        `In a product, install @lumen/tokens. The rule option "tokenMap" sets the path.`
    );
  }
  const changed = statSync(file).mtimeMs;
  const known = cache.get(file);
  if (known?.changed === changed) return known.tokens;
  let map;
  try {
    map = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    throw new Error(`The Lumen token map cannot be read: ${file}. ${error.message}`);
  }
  if (!Array.isArray(map.tokens))
    throw new Error(`The Lumen token map has no "tokens" list: ${file}`);
  const tokens = index(map.tokens);
  cache.set(file, { changed, tokens });
  return tokens;
}

/** One spelling for equal values: `#FFF` and `#ffffffff`, `1rem` and `16px`, `.5` and `0.5`. */
function normalize(value) {
  let text = value.trim().toLowerCase().replaceAll("_", " ");
  text = text.replace(
    /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+)(%?))?\s*\)/g,
    (_, r, g, b, alpha = "1", percent) =>
      hex([r, g, b, (Number(alpha) * 255) / (percent ? 100 : 1)])
  );
  text = text.replace(
    /#([0-9a-f]{3,4})\b(?![0-9a-f])/g,
    (_, short) => `#${[...short].map((digit) => digit + digit).join("")}`
  );
  text = text.replace(/#([0-9a-f]{6})ff\b/g, "#$1");
  text = text.replace(AMOUNT, (_, number, unit) => {
    const scale = unit === "rem" ? 16 : unit === "s" ? 1000 : 1;
    const amount = Number((Number(number) * scale).toFixed(4));
    return amount === 0 ? "0" : `${amount}${unit === "rem" || unit === "px" ? "px" : "ms"}`;
  });
  return text.replace(/\s+/g, " ").replace(/ ?, ?/g, ",");
}

function hex(parts) {
  return `#${parts.map((part) => Math.round(Number(part)).toString(16).padStart(2, "0")).join("")}`;
}

function index(list) {
  const themeKeys = {};
  const tokens = list.map((token) => {
    for (const { theme, key } of token.tailwind ?? []) (themeKeys[theme] ??= new Set()).add(key);
    return {
      name: token.cssVariable,
      category: token.category,
      key: token.tailwind?.[0]?.key,
      value: normalize(token.values.light),
      // A token that changes with the theme or the screen does not equal one fixed value.
      varies:
        Boolean(token.values.responsive) ||
        (token.values.dark ?? token.values.light) !== token.values.light
    };
  });
  return {
    /** Is this Tailwind theme key defined by Lumen? For example `colors`, `red-700`. */
    hasKey: (theme, key) => themeKeys[theme]?.has(key) ?? false,
    /** Tokens with exactly this value. */
    find: (value, accepts) => {
      const wanted = normalize(value);
      return tokens.filter((token) => token.value === wanted && accepts(token));
    }
  };
}

module.exports = { loadTokens, normalize };
