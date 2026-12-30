"use strict";

/** Stands for `${...}` in a template literal: the rule cannot know its value. */
const DYNAMIC = "\uE000";

const NAMED_COLORS = new Set(
  `aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet
  brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue
  darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange
  darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise
  darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen
  fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred
  indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan
  lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen
  lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta
  maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue
  mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin
  navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen
  paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red
  rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue
  slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white
  whitesmoke yellow yellowgreen`.split(/\s+/)
);

const COLOR =
  /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![0-9a-z_-])|\b(?:rgb|hsl)a?\([^()]*\)|\b(?:hwb|lab|lch|oklab|oklch)\([^()]*\)/gi;
/** Only one way to read each number, so a long one cannot make the search slow. */
const NUMBER = "(?:\\d+(?:\\.\\d+)?|\\.\\d+)";
const LENGTH = new RegExp(
  `(?<![\\w.#-])-?(?:${NUMBER}|${DYNAMIC})(px|rem|em|ch|ex|pt|vh|vw|dvh|svh|lvh|dvw|vmin|vmax|cqw|cqh|ms|s)(?![\\w%])`,
  "gi"
);
const PLAIN_NUMBER = new RegExp(`(?<![\\w.#${DYNAMIC}-])-?${NUMBER}(?![\\w%.])`, "g");

/** Removes `url(...)`, and `var(...)` with a fallback inside it, so only literals are left. */
function withoutReferences(value) {
  let text = value.replace(/url\([^()]*\)/gi, "");
  for (let before; before !== text;) {
    before = text;
    text = text.replace(/\b(?:var|theme|env)\([^()]*\)/g, " ");
  }
  return text;
}

const isZero = (literal) => Number.parseFloat(literal) === 0;

/** `rgb(var(--x) / 40%)` gets its color from a token, so it is not a raw color. */
const TOKEN_COLOR = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\([^()]*var\([^()]*\)[^()]*\)/gi;

/** Raw colors in a value, and named ones such as `tomato` where a color is expected. */
function rawColors(value, { named = false } = {}) {
  const text = withoutReferences(value.replace(TOKEN_COLOR, " "));
  const found = [...text.matchAll(COLOR)].map(([match]) => match);
  if (named) {
    for (const [word] of text.replace(COLOR, " ").matchAll(/(?<![\w#-])[a-z]+(?![\w(-])/gi))
      if (NAMED_COLORS.has(word.toLowerCase())) found.push(word);
  }
  return found;
}

/** Literal sizes and times in a value, without zeros. Percentages are relative, so they are left out. */
function literals(value, { numbers = false } = {}) {
  const text = withoutReferences(value);
  const found = [...text.matchAll(LENGTH)].map(([match]) => match);
  // `calc(var(--x) * 2)` scales a token; a number alone is a value only where the caller says so.
  if (numbers) found.push(...[...text.matchAll(PLAIN_NUMBER)].map(([match]) => match));
  return found.filter((literal) => !isZero(literal));
}

const display = (value) => value.replaceAll(DYNAMIC, "${…}").replaceAll('"', "'");

module.exports = { DYNAMIC, NUMBER, NAMED_COLORS, display, literals, rawColors };
