"use strict";

const { DYNAMIC, literals, rawColors } = require("./values.cjs");

const COLOR_UTILITIES =
  "bg|text|border(?:-[xytrblse])?|ring|ring-offset|outline|divide|from|via|to|fill|stroke|shadow|accent|caret|decoration|placeholder";
const PALETTE =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const CORE_COLOR = new RegExp(
  `^(${COLOR_UTILITIES})-((?:${PALETTE})-(?:50|[1-9]00|950)|black|white)(?:/(\\d+|\\[[^\\]]+\\]))?$`
);
const COLOR_UTILITY = new RegExp(`^(?:${COLOR_UTILITIES})$`);
const CORE_FONT_SIZES = {
  xs: "12px",
  sm: "14px",
  base: "16px",
  lg: "18px",
  xl: "20px",
  "2xl": "24px",
  "3xl": "30px",
  "4xl": "36px",
  "5xl": "48px",
  "6xl": "60px",
  "7xl": "72px",
  "8xl": "96px",
  "9xl": "128px"
};
const CORE_EASINGS = {
  linear: "linear",
  in: "cubic-bezier(0.4, 0, 1, 1)",
  out: "cubic-bezier(0, 0, 0.2, 1)",
  "in-out": "cubic-bezier(0.4, 0, 0.2, 1)"
};
const SPACING = /^(?:[pm][xytrblse]?|gap(?:-[xy])?|space-[xy]|scroll-[pm][xytrblse]?|indent)$/;
const INSET = /^(?:inset(?:-[xy])?|top|right|bottom|left|start|end)$/;
const MOTION = /^(?:duration|delay|ease|transition|animate)$/;

/**
 * A finding: `value` identifies it, `literals` are the parts to look up, and
 * `utility` is the Tailwind prefix to suggest a class with, if there is one.
 * @typedef {{ category: string, value: string, literals: string[], utility?: string, negative?: boolean, core?: boolean }} Finding
 */

/** Removes variants, `!`, and `-`: `md:hover:!-mt-[7px]` is `mt-[7px]`. */
function splitClass(name) {
  let depth = 0;
  let start = 0;
  for (let position = 0; position < name.length; position++) {
    const char = name[position];
    if (char === "[" || char === "(") depth++;
    else if (char === "]" || char === ")") depth--;
    else if (char === ":" && depth === 0) start = position + 1;
  }
  const plain = name.slice(start).replace(/^!/, "").replace(/!$/, "");
  return { utility: plain.replace(/^-/, ""), negative: plain.startsWith("-") };
}

/** Checks one class name. @returns {Finding[]} */
function classifyClass(name, tokens) {
  const { utility, negative } = splitClass(name);
  const property = /^\[([a-z-]+):(.+)\]$/.exec(utility);
  if (property) return classifyProperty(property[1], property[2].replaceAll("_", " "));

  const arbitrary = /^([a-z][a-z-]*)-\[(.+)\](?:\/(?:\d+|\[[^\]]+\]))?$/.exec(utility);
  if (arbitrary) return classifyArbitrary(arbitrary[1], arbitrary[2], negative);

  const color = CORE_COLOR.exec(utility);
  if (color && !tokens.hasKey("colors", color[2])) {
    const base = { black: "#000000", white: "#ffffff" }[color[2]];
    return [
      {
        category: "color",
        value: utility,
        literals: base ? [withAlpha(base, color[3])].filter(Boolean) : [],
        utility: color[1],
        core: true
      }
    ];
  }
  const core = (category, literal, prefix) => [
    { category, value: utility, literals: literal ? [literal] : [], utility: prefix, core: true }
  ];
  const size = /^text-([a-z0-9]+)(?:\/.+)?$/.exec(utility);
  if (size && size[1] in CORE_FONT_SIZES && !tokens.hasKey("fontSize", size[1]))
    return core("font-size", CORE_FONT_SIZES[size[1]], "text");
  if (/^(?:drop-)?shadow(?:-(?:sm|md|lg|xl|2xl|inner))?$/.test(utility)) return core("shadow");
  const time = /^(duration|delay)-(\d+)$/.exec(utility);
  if (time && Number(time[2]) !== 0) return core("motion", `${time[2]}ms`, time[1]);
  const easing = /^ease-(linear|in|out|in-out)$/.exec(utility);
  if (easing) return core("motion", CORE_EASINGS[easing[1]], "ease");
  return [];
}

function withAlpha(color, opacity) {
  if (!opacity) return color;
  const amount = opacity.startsWith("[")
    ? Number(opacity.slice(1, -1).replace("%", "")) / (opacity.includes("%") ? 100 : 1)
    : Number(opacity) / 100;
  if (Number.isNaN(amount)) return null;
  return (
    color +
    Math.round(amount * 255)
      .toString(16)
      .padStart(2, "0")
  );
}

function classifyArbitrary(utility, written, negative) {
  // `text-[length:14px]`: the hint only tells Tailwind what the value is.
  const value = written
    .replace(/^(?:length|color|size|number|percentage|shadow|position|image|url):/, "")
    .replaceAll("_", " ");
  const finding = (category, options) => {
    const found = literals(value, options);
    return found.length ? [{ category, value, literals: found, utility, negative }] : [];
  };
  if (/^(?:drop-)?shadow$/.test(utility)) return shadow(value, utility);
  if (COLOR_UTILITY.test(utility)) {
    const colors = rawColors(value, { named: true });
    if (colors.length)
      return colors.map((color) => ({
        category: "color",
        value: color,
        literals: [color],
        utility
      }));
  }
  if (utility === "text") return finding("font-size");
  if (utility === "leading") return finding("line-height", { numbers: true });
  if (utility === "tracking") return finding("letter-spacing");
  if (SPACING.test(utility)) return finding("spacing");
  if (INSET.test(utility)) return finding("inset");
  if (/^rounded(?:-[a-z]{1,2})?$/.test(utility)) return finding("radius");
  if (MOTION.test(utility)) return motion(value, utility);
  return [];
}

function shadow(value, utility) {
  // `shadow-[#fff]` and `shadow-[0_0_4px_var(--x)]` both contain a literal.
  const colors = rawColors(value, { named: true });
  return colors.length || literals(value).length
    ? [{ category: "shadow", value, literals: [value], utility }]
    : [];
}

function motion(value, utility) {
  const curves = [...value.matchAll(/cubic-bezier\([^()]*\)/g)]
    .map(([curve]) => curve)
    .filter((curve) => !curve.includes("var(") && !curve.includes(DYNAMIC));
  const times = literals(value).filter((literal) => /m?s$/.test(literal));
  const found = [...times, ...curves];
  return found.length ? [{ category: "motion", value, literals: found, utility }] : [];
}

const COLOR_PROPERTY =
  /color$|^(?:background(?:image)?|fill|stroke|border(?:top|right|bottom|left)?|outline)$/i;

/** Checks one CSS property of a style object, or of `[property:value]`. @returns {Finding[]} */
function classifyProperty(name, value) {
  const property = name.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
  if (property.startsWith("--")) {
    return rawColors(value).map((color) => ({
      category: "color",
      value: color,
      literals: [color]
    }));
  }
  if (/shadow$/i.test(property)) return shadow(value);
  const colors = rawColors(value, { named: COLOR_PROPERTY.test(property) });
  if (colors.length)
    return colors.map((color) => ({ category: "color", value: color, literals: [color] }));
  const finding = (category, options) => {
    const found = literals(value, options);
    return found.length ? [{ category, value, literals: found }] : [];
  };
  if (property === "fontSize") return finding("font-size");
  if (property === "lineHeight") return finding("line-height", { numbers: true });
  if (property === "letterSpacing") return finding("letter-spacing");
  if (/^(?:padding|margin|scrollPadding|scrollMargin|gap|rowGap|columnGap)/.test(property))
    return finding("spacing");
  if (/^(?:top|right|bottom|left|inset)/.test(property)) return finding("inset");
  if (/radius$/i.test(property)) return finding("radius");
  if (/^(?:transition|animation)/.test(property)) return motion(value);
  return [];
}

/** React adds `px` to a number, except for these properties. */
const UNITLESS =
  /^(?:lineHeight|opacity|zIndex|flex|flexGrow|flexShrink|order|fontWeight|scale|zoom)$/;
const numberToCss = (property, number) =>
  UNITLESS.test(property) || property.startsWith("--") ? String(number) : `${number}px`;

module.exports = { COLOR_PROPERTY, classifyClass, classifyProperty, numberToCss };
