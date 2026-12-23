import { finding } from "../context.mjs";

export const id = "dtcg";
export const title = "DTCG token export";

export const CSS_PATH = "packages/tokens/dist/css/variables.css";

/**
 * The DTCG export (packages/tokens/dist/dtcg) must parse as DTCG 2025.10 and
 * describe exactly the tokens @lumen/tokens/css ships. `context.dtcg` is the
 * output of scripts/conformance/load-dtcg.mjs: @terrazzo/parser's validation
 * result and the resolved tokens for every theme and viewport. For each of
 * those combinations, every CSS custom property must have one DTCG token
 * whose resolved value equals it, and every DTCG token must name a CSS
 * property that exists. Terrazzo lint warnings are reported as warnings.
 *
 * The CSS side is parsed here, independently of the exporter in
 * packages/tokens/scripts/dtcg.mjs, so a translation bug in either shows up.
 */
export function run(context) {
  if (!context.dtcg) return [finding("unverifiable", "no DTCG load result supplied")];
  const { error, warnings = [], permutations = [] } = context.dtcg;
  const findings = warnings.map((message) => finding("warning", `@terrazzo/parser: ${message}`));
  if (error)
    return [...findings, finding("error", `@terrazzo/parser rejected the export: ${error}`)];
  if (!context.exists(CSS_PATH)) return [...findings, finding("error", `${CSS_PATH} is missing`)];

  const blocks = cssBlocks(context.read(CSS_PATH));
  for (const { input, tokens } of permutations) {
    const label = Object.entries(input)
      .map(([name, value]) => `${name}=${value}`)
      .join(", ");
    const expected = expectedValues(blocks, input);
    if (!expected) {
      findings.push(finding("error", `${label}: no CSS block matches this combination`));
      continue;
    }
    const byVariable = new Map();
    for (const [path, token] of Object.entries(tokens)) {
      const variable = token.extensions.cssVariable;
      if (!variable) {
        findings.push(finding("error", `${label}: ${path} has no com.lumen cssVariable`));
        continue;
      }
      if (byVariable.has(variable))
        findings.push(
          finding(
            "error",
            `${label}: ${path} and ${byVariable.get(variable)} both map to ${variable}`
          )
        );
      byVariable.set(variable, path);
      if (!expected.has(variable)) {
        findings.push(
          finding("error", `${label}: ${path} names ${variable}, which the CSS does not define`)
        );
        continue;
      }
      const problem = compare(token, expected.get(variable));
      if (problem) findings.push(finding("error", `${label}: ${path} (${variable}) ${problem}`));
    }
    for (const variable of expected.keys())
      if (!byVariable.has(variable))
        findings.push(finding("error", `${label}: ${variable} has no DTCG token`));
  }
  return findings;
}

/** Custom-property declarations by block: root, dark theme, and @media :root overrides. */
export function cssBlocks(css) {
  const declarations = (body) =>
    new Map(
      [...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((match) => [match[1], match[2].trim()])
    );
  const block = (pattern) => {
    const match = css.match(pattern);
    return match ? declarations(match[1]) : null;
  };
  const media = [...css.matchAll(/@media\s*([^{]+)\{\s*:root\s*\{([^}]*)\}\s*\}/g)].map(
    (match) => ({
      condition: match[1].trim(),
      values: declarations(match[2])
    })
  );
  return {
    root: block(/^:root\s*\{([^}]*)\}/m),
    dark: block(/^\[data-theme="dark"\]\s*\{([^}]*)\}/m),
    media
  };
}

/** The CSS value of every custom property in one theme/viewport combination. */
function expectedValues(blocks, input) {
  if (!blocks.root) return null;
  const values = new Map(blocks.root);
  if (input.theme === "dark") {
    if (!blocks.dark) return null;
    for (const [name, value] of blocks.dark) values.set(name, value);
  } else if (input.theme && input.theme !== "light") return null;
  const tablet = parseFloat(values.get("--breakpoint-tablet"));
  const desktop = parseFloat(values.get("--breakpoint-desktop"));
  const conditions = {
    tablet: `(min-width: ${tablet}px) and (max-width: ${desktop - 1}px)`,
    mobile: `(max-width: ${tablet - 1}px)`
  };
  if (input.viewport && input.viewport !== "desktop") {
    const block = blocks.media.find((item) => item.condition === conditions[input.viewport]);
    if (!block) return null;
    for (const [name, value] of block.values) values.set(name, value);
  }
  return values;
}

const round = (number) => Math.round(number * 1000) / 1000;

/** A CSS color as [r, g, b] (0-255) and alpha. */
function cssColor(text) {
  const hex = text.match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);
  if (hex)
    return {
      rgb: [0, 2, 4].map((offset) => parseInt(hex[1].slice(offset, offset + 2), 16)),
      alpha: hex[2] ? round(parseInt(hex[2], 16) / 255) : 1
    };
  const fn = text.match(/^rgba?\(([^)]*)\)$/i);
  if (!fn) return null;
  const parts = fn[1].split(",").map((part) => Number(part.trim()));
  return { rgb: parts.slice(0, 3), alpha: parts[3] ?? 1 };
}

function sameColor(dtcg, text) {
  const css = cssColor(text);
  if (!css || dtcg?.colorSpace !== "srgb") return false;
  const components = dtcg.components.map((channel) => Math.round(channel * 255));
  return (
    components.every((channel, index) => channel === css.rgb[index]) &&
    round(dtcg.alpha ?? 1) === round(css.alpha) &&
    (!dtcg.hex ||
      dtcg.hex.toLowerCase() === `#${css.rgb.map((c) => c.toString(16).padStart(2, "0")).join("")}`)
  );
}

const length = (dimension) => `${dimension.value}${dimension.unit}`;
const lengthOf = (text) => {
  const match = text.match(/^(-?[\d.]+)(px)?$/);
  return match ? `${Number(match[1])}px` : null;
};

/** A CSS shadow list as comparable layers. */
function cssShadow(text) {
  return text.split(/,(?![^(]*\))/).map((layer) => {
    const inset = /^\s*inset\s/.test(layer);
    const body = layer.replace(/^\s*inset\s+/, "").trim();
    const color = body.match(/(rgba?\([^)]*\)|#[0-9a-f]{6,8})$/i)?.[1];
    const lengths = body
      .slice(0, body.length - (color?.length ?? 0))
      .trim()
      .split(/\s+/)
      .map(lengthOf);
    while (lengths.length < 4) lengths.push("0px");
    return { inset, color, lengths };
  });
}

const EASINGS = {
  linear: [0, 0, 1, 1],
  ease: [0.25, 0.1, 0.25, 1],
  "ease-in": [0.42, 0, 1, 1],
  "ease-out": [0, 0, 0.58, 1],
  "ease-in-out": [0.42, 0, 0.58, 1]
};

/** Why a resolved DTCG token does not equal a CSS value, or null when it does. */
export function compare(token, css) {
  const { type, value } = token;
  const differs = (shown) => `is ${shown} in DTCG but ${css} in CSS`;
  switch (type) {
    case "color":
      return sameColor(value, css) ? null : differs(value?.hex ?? JSON.stringify(value));
    case "dimension":
    case "duration":
      return length(value) === css ? null : differs(length(value));
    case "number":
    case "fontWeight":
      return Number(value) === Number(css) ? null : differs(value);
    case "fontFamily": {
      const list = (Array.isArray(value) ? value : [value])
        .map((family) => (family.includes(" ") ? `"${family}"` : family))
        .join(", ");
      return list === css ? null : differs(list);
    }
    case "cubicBezier": {
      const fn = css.match(/^cubic-bezier\(([^)]*)\)$/);
      const expected = EASINGS[css] ?? fn?.[1].split(",").map((part) => Number(part.trim()));
      return expected && expected.every((number, index) => number === value[index])
        ? null
        : differs(`cubic-bezier(${value.join(", ")})`);
    }
    case "shadow": {
      const layers = Array.isArray(value) ? value : [value];
      const expected = cssShadow(css);
      const same =
        layers.length === expected.length &&
        layers.every((layer, index) => {
          const other = expected[index];
          return (
            Boolean(layer.inset) === other.inset &&
            sameColor(layer.color, other.color ?? "") &&
            [layer.offsetX, layer.offsetY, layer.blur, layer.spread].map(length).join(" ") ===
              other.lengths.join(" ")
          );
        });
      return same ? null : differs(JSON.stringify(layers));
    }
    case "gradient": {
      // DTCG gradients have no angle; the exact CSS is kept in $extensions.
      if (token.extensions.css !== css)
        return `keeps ${token.extensions.css} but the CSS is ${css}`;
      const colors = [...css.matchAll(/#[0-9a-f]{6}\b|rgba?\([^)]*\)/gi)].map((match) => match[0]);
      return colors.length === value.length &&
        value.every((stop, index) => sameColor(stop.color, colors[index]))
        ? null
        : differs(JSON.stringify(value));
    }
    default:
      return `has type ${type}, which the check cannot compare`;
  }
}
