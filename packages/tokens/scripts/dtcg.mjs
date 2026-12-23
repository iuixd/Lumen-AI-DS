// DTCG export (P1.04): writes the token set in the Design Tokens Community
// Group Format Module 2025.10, with a 2025.10 Resolver document for the light
// and dark themes and the desktop/tablet/mobile viewports.
//
// The JSON in src/ stays the source of truth (the Figma sync procedure edits
// it); this module translates it with the same units and calculations the
// CSS emitter in build.mjs applies, so both outputs describe the same values.
// Every token records its CSS custom property in
// $extensions["com.lumen"].cssVariable, the key that links it to
// dist/css/variables.css and dist/token-map.json. The `dtcg` conformance
// check validates the files with @terrazzo/parser and compares every resolved
// value with the generated CSS.

export const DTCG_VERSION = "2025.10";
const EXTENSION = "com.lumen";

const kebab = (value) => String(value).replace(/[._]/g, "-");

/** "#RRGGBB", "#RRGGBBAA", or "rgba(r, g, b, a)" as a DTCG sRGB color. */
export function colorValue(css) {
  const text = String(css).trim();
  let rgb;
  let alpha = 1;
  const hex = text.match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);
  if (hex) {
    rgb = [0, 2, 4].map((offset) => parseInt(hex[1].slice(offset, offset + 2), 16));
    if (hex[2]) alpha = Math.round((parseInt(hex[2], 16) / 255) * 1000) / 1000;
  } else {
    const fn = text.match(
      /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i
    );
    if (!fn) throw new Error(`Cannot express color "${css}" in DTCG`);
    rgb = fn.slice(1, 4).map(Number);
    if (fn[4] !== undefined) alpha = Number(fn[4]);
  }
  const value = {
    colorSpace: "srgb",
    components: rgb.map((channel) => Math.round((channel / 255) * 1e6) / 1e6),
    hex: `#${rgb.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`
  };
  if (alpha !== 1) value.alpha = alpha;
  return value;
}

const px = (value) => ({ value, unit: "px" });

/** "0px 2px 4px -1px rgba(...)" layers (optionally "inset") as DTCG shadows. */
export function shadowValue(css) {
  const layers = String(css)
    .split(/,(?![^(]*\))/)
    .map((layer) => layer.trim());
  const shadows = layers.map((layer) => {
    const inset = /^inset\s/.test(layer);
    const body = layer.replace(/^inset\s+/, "");
    const color = body.match(/(rgba?\([^)]*\)|#[0-9a-f]{6,8})\s*$/i);
    if (!color) throw new Error(`Cannot express shadow "${css}" in DTCG`);
    const lengths = body
      .slice(0, color.index)
      .trim()
      .split(/\s+/)
      .map((length) => {
        const match = length.match(/^(-?[\d.]+)(px)?$/);
        if (!match) throw new Error(`Cannot express shadow length "${length}" in DTCG`);
        return Number(match[1]);
      });
    const [offsetX, offsetY, blur = 0, spread = 0] = lengths;
    const shadow = {
      color: colorValue(color[1]),
      offsetX: px(offsetX),
      offsetY: px(offsetY),
      blur: px(blur),
      spread: px(spread)
    };
    if (inset) shadow.inset = true;
    return shadow;
  });
  return shadows.length === 1 ? shadows[0] : shadows;
}

const NAMED_EASINGS = {
  linear: [0, 0, 1, 1],
  ease: [0.25, 0.1, 0.25, 1],
  "ease-in": [0.42, 0, 1, 1],
  "ease-out": [0, 0, 0.58, 1],
  "ease-in-out": [0.42, 0, 0.58, 1]
};

/** A CSS easing keyword or cubic-bezier() as a DTCG cubicBezier. */
export function cubicBezierValue(css) {
  const text = String(css).trim();
  if (NAMED_EASINGS[text]) return NAMED_EASINGS[text];
  const match = text.match(/^cubic-bezier\(([^)]*)\)$/);
  if (!match) throw new Error(`Cannot express easing "${css}" in DTCG`);
  return match[1].split(",").map((part) => Number(part.trim()));
}

/**
 * linear-gradient() as DTCG gradient stops. DTCG gradients have no angle and
 * limit positions to 0-1, so the exact CSS is also kept in $extensions.
 */
function gradientValue(css) {
  const match = String(css).match(/^linear-gradient\((.*)\)$/);
  if (!match) throw new Error(`Cannot express gradient "${css}" in DTCG`);
  const parts = match[1].split(/,(?![^(]*\))/).map((part) => part.trim());
  const stops = parts.filter((part) => !/deg$|^to /.test(part));
  return stops.map((stop) => {
    const [, color, position] = stop.match(/^(\S+)\s+(-?[\d.]+)%$/) ?? [];
    if (!color) throw new Error(`Cannot express gradient stop "${stop}" in DTCG`);
    return {
      color: colorValue(color),
      position: Math.min(1, Math.max(0, Math.round((Number(position) / 100) * 1e6) / 1e6))
    };
  });
}

/** Walks `{ value }` leaves, skipping `_comment`-style keys. */
function leaves(object, visit, path = []) {
  for (const [key, entry] of Object.entries(object)) {
    if (key.startsWith("_")) continue;
    if (entry && typeof entry === "object" && "value" in entry) visit([...path, key], entry);
    else if (entry && typeof entry === "object") leaves(entry, visit, [...path, key]);
  }
}

/** Collects tokens for one DTCG file and nests them by path. */
class Layer {
  constructor() {
    this.tree = {};
  }

  add(path, type, value, cssVariable, { description, extensions } = {}) {
    let group = this.tree;
    for (const segment of path.slice(0, -1)) {
      group[segment] ??= {};
      if ("$value" in group[segment])
        throw new Error(`DTCG path ${path.join(".")} nests under the token ${segment}`);
      group = group[segment];
    }
    const name = path.at(-1);
    if (group[name]) throw new Error(`Duplicate DTCG token ${path.join(".")}`);
    const token = { $type: type, $value: value };
    if (description) token.$description = description;
    token.$extensions = { [EXTENSION]: { cssVariable, ...extensions } };
    group[name] = token;
  }
}

/**
 * Builds the DTCG files. `sources` holds the parsed src/*.json documents,
 * keyed as build.mjs reads them.
 */
export function buildDtcg(sources) {
  const {
    colorPrimitives,
    semanticColor,
    typography,
    spacing,
    radius,
    shadow,
    divider,
    gradient,
    breakpoint,
    input,
    motion,
    contentState,
    toast,
    iconButton,
    size,
    opacity
  } = sources;
  const base = new Layer();
  const themes = { light: new Layer(), dark: new Layer() };
  const viewports = { tablet: new Layer(), mobile: new Layer() };

  // A semantic color can share its CSS name with a primitive (badge.default-bg
  // is both). The CSS declares the semantic one later, so it wins; the export
  // matches by leaving that primitive out and writing references to it as its
  // literal value.
  const semanticNames = new Set();
  for (const theme of ["light", "dark"])
    for (const [group, tokens] of Object.entries(semanticColor[theme]))
      for (const name of Object.keys(tokens)) semanticNames.add(`--color-${group}-${kebab(name)}`);
  const shadowedPrimitives = new Map();
  leaves(colorPrimitives, (path, entry) => {
    const cssVariable = `--color-${kebab(path.join("."))}`;
    if (semanticNames.has(cssVariable)) shadowedPrimitives.set(path.join("."), entry.value);
    else base.add(["color", ...path], "color", colorValue(entry.value), cssVariable);
  });
  for (const [key, entry] of Object.entries(spacing.layout))
    base.add(["spacing", "layout", key], "dimension", px(entry.value), `--spacing-layout-${key}`);
  for (const [key, entry] of Object.entries(spacing.space))
    base.add(["spacing", key], "dimension", px(entry.value), `--spacing-${key}`);
  leaves(radius, ([key], entry) =>
    base.add(["radius", key], "dimension", px(entry.value), `--radius-${key}`)
  );
  leaves(shadow, ([group, name], entry) =>
    base.add(
      ["shadow", group, name],
      "shadow",
      shadowValue(entry.value),
      `--shadow-${group}-${kebab(name)}`
    )
  );
  leaves(divider, ([group, name], entry) =>
    base.add(
      ["divider", group, name],
      "color",
      colorValue(entry.value),
      `--divider-${group}-${kebab(name)}`
    )
  );
  leaves(gradient, ([key], entry) =>
    base.add(
      ["gradient", key],
      "gradient",
      gradientValue(entry.value),
      `--gradient-${kebab(key)}`,
      {
        extensions: { css: entry.value }
      }
    )
  );
  leaves(typography.fontFamily, ([key], entry) =>
    base.add(["font", key], "fontFamily", entry.value, `--font-${kebab(key)}`)
  );

  const typeScale = (layer, key, values, description) => {
    const lineHeight =
      typeof values.lineHeight === "number"
        ? ["dimension", px(values.lineHeight)]
        : ["number", Number(values.lineHeight)];
    if (values.fontSize !== undefined)
      layer.add(["text", key, "size"], "dimension", px(values.fontSize), `--text-${key}-size`, {
        description
      });
    if (values.lineHeight !== undefined)
      layer.add(["text", key, "line-height"], ...lineHeight, `--text-${key}-line-height`, {
        description
      });
    if (values.weight !== undefined)
      layer.add(["text", key, "weight"], "fontWeight", values.weight, `--text-${key}-weight`, {
        description
      });
    if (values.letterSpacing !== undefined)
      layer.add(
        ["text", key, "letter-spacing"],
        "dimension",
        px(values.letterSpacing),
        `--text-${key}-letter-spacing`,
        {
          description
        }
      );
  };
  for (const [key, entry] of Object.entries(typography.scale)) {
    typeScale(base, key, entry, entry.usage);
    if (entry.dark) typeScale(themes.dark, key, entry.dark);
    if (entry.tablet) typeScale(viewports.tablet, key, entry.tablet);
    if (entry.mobile) typeScale(viewports.mobile, key, entry.mobile);
  }

  leaves(breakpoint, ([key], entry) =>
    base.add(["breakpoint", key], "dimension", px(entry.value), `--breakpoint-${kebab(key)}`)
  );
  const geometry = (prefix, document) =>
    leaves(document, (path, entry) =>
      base.add(
        [prefix, ...path],
        "dimension",
        px(entry.value),
        `--${prefix}-${kebab(path.join("-"))}`
      )
    );
  geometry("input", input);
  for (const [key, entry] of Object.entries(motion.duration))
    base.add(
      ["duration", key],
      "duration",
      { value: entry.value, unit: "ms" },
      `--duration-${kebab(key)}`,
      {
        description: entry.usage
      }
    );
  for (const [key, entry] of Object.entries(motion.easing))
    base.add(
      ["easing", key],
      "cubicBezier",
      cubicBezierValue(entry.value),
      `--easing-${kebab(key)}`,
      {
        description: entry.usage
      }
    );
  for (const [key, entry] of Object.entries(motion.opacity))
    base.add(["opacity", key], "number", entry.value, `--opacity-${kebab(key)}`, {
      description: entry.usage
    });
  // Authored as a fraction of the skeleton loop; resolved to ms as in the CSS.
  leaves(motion.stagger, ([key], entry) =>
    base.add(
      ["duration", "stagger", key],
      "duration",
      { value: entry.value * motion.duration["skeleton-pulse"].value, unit: "ms" },
      `--duration-stagger-${kebab(key)}`,
      { description: entry.usage }
    )
  );
  geometry("content-state", contentState);
  geometry("toast", toast);
  geometry("icon-button", iconButton);
  geometry("size", size);
  leaves(opacity, ([key], entry) =>
    base.add(["opacity", key], "number", entry.value, `--opacity-${kebab(key)}`)
  );

  // Semantic colors alias the primitives, per theme.
  for (const [theme, layer] of Object.entries(themes))
    for (const [group, tokens] of Object.entries(semanticColor[theme]))
      for (const [name, reference] of Object.entries(tokens)) {
        const cssVariable = `--color-${group}-${kebab(name)}`;
        if (shadowedPrimitives.has(reference))
          layer.add(
            ["color", group, name],
            "color",
            colorValue(shadowedPrimitives.get(reference)),
            cssVariable,
            {
              extensions: { primitive: reference }
            }
          );
        else layer.add(["color", group, name], "color", `{color.${reference}}`, cssVariable);
      }

  const files = {
    "base.tokens.json": base.tree,
    "theme-light.tokens.json": themes.light.tree,
    "theme-dark.tokens.json": themes.dark.tree,
    "viewport-desktop.tokens.json": {},
    "viewport-tablet.tokens.json": viewports.tablet.tree,
    "viewport-mobile.tokens.json": viewports.mobile.tree
  };
  files["lumen.resolver.json"] = {
    name: "Lumen",
    version: DTCG_VERSION,
    description:
      "Lumen design tokens. theme matches [data-theme] in @lumen/tokens/css; viewport matches its responsive breakpoints (tablet 768-1023px, mobile below 768px).",
    sets: { base: { sources: [{ $ref: "base.tokens.json" }] } },
    modifiers: {
      theme: {
        contexts: {
          light: [{ $ref: "theme-light.tokens.json" }],
          dark: [{ $ref: "theme-dark.tokens.json" }]
        },
        default: "light"
      },
      viewport: {
        contexts: {
          desktop: [{ $ref: "viewport-desktop.tokens.json" }],
          tablet: [{ $ref: "viewport-tablet.tokens.json" }],
          mobile: [{ $ref: "viewport-mobile.tokens.json" }]
        },
        default: "desktop"
      }
    },
    resolutionOrder: [
      { $ref: "#/sets/base" },
      { $ref: "#/modifiers/theme" },
      { $ref: "#/modifiers/viewport" }
    ]
  };
  return files;
}
