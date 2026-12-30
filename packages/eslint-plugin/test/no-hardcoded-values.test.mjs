import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { Linter } from "eslint";

const require = createRequire(import.meta.url);
const plugin = require("../src/index.cjs");
const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const rootRequire = createRequire(path.join(repository, "package.json"));
const tokenMap = path.join(repository, "packages/tokens/dist/token-map.json");
const RULE = "@lumen/no-hardcoded-values";

const linter = new Linter({ cwd: repository });
linter.defineParser("ts", rootRequire("@typescript-eslint/parser"));
linter.defineRule(RULE, plugin.rules["no-hardcoded-values"]);

function lint(code, options = { tokenMap }) {
  const messages = linter.verify(
    code,
    {
      parser: "ts",
      parserOptions: { ecmaVersion: 2022, sourceType: "module", ecmaFeatures: { jsx: true } },
      rules: { [RULE]: ["error", options] }
    },
    { filename: "Example.tsx" }
  );
  const broken = messages.find(({ fatal }) => fatal);
  assert.equal(broken, undefined, broken?.message);
  return messages;
}
const found = (code) =>
  lint(code).map((message) => {
    const { category, value } = plugin.parseMessage(message);
    return `${category}: ${value}`;
  });
const inClass = (name) => found(`<div className="${name}" />`);
const inStyle = (style) => found(`<div style={{ ${style} }} />`);

/** Each case is [code, what the rule reports]. */
const check = (run, cases) => {
  for (const [input, ...expected] of cases)
    it(`${input}${expected.length ? "" : " (allowed)"}`, () =>
      assert.deepEqual(run(input), expected));
};

describe("level 1: one value in one class", () => {
  check(inClass, [
    ["bg-[#0c77da]", "color: #0c77da"],
    ["bg-[#fff]", "color: #fff"],
    ["text-[rgb(1,2,3)]", "color: rgb(1,2,3)"],
    ["text-[rgba(0,0,0,0.5)]", "color: rgba(0,0,0,0.5)"],
    ["fill-[hsl(10_20%_30%)]", "color: hsl(10 20% 30%)"],
    ["bg-[oklch(0.7_0.1_200)]", "color: oklch(0.7 0.1 200)"],
    ["border-[tomato]", "color: tomato"],
    ["bg-black", "color: bg-black"],
    ["bg-slate-500", "color: bg-slate-500"],
    ["text-[14px]", "font-size: 14px"],
    ["text-[length:14px]", "font-size: 14px"],
    ["text-sm", "font-size: text-sm"],
    ["leading-[26px]", "line-height: 26px"],
    ["leading-[1.7]", "line-height: 1.7"],
    ["tracking-[-1.5px]", "letter-spacing: -1.5px"],
    ["p-[7px]", "spacing: 7px"],
    ["mx-[0.4rem]", "spacing: 0.4rem"],
    ["gap-x-[3px]", "spacing: 3px"],
    ["space-y-[3px]", "spacing: 3px"],
    ["top-[6px]", "inset: 6px"],
    ["inset-x-[6px]", "inset: 6px"],
    ["rounded-[8px]", "radius: 8px"],
    ["rounded-tl-[8px]", "radius: 8px"],
    ["shadow-[0_2px_4px_#0003]", "shadow: 0 2px 4px #0003"],
    ["shadow-lg", "shadow: shadow-lg"],
    ["shadow", "shadow: shadow"],
    ["duration-200", "motion: duration-200"],
    ["duration-[150ms]", "motion: 150ms"],
    ["ease-out", "motion: ease-out"],
    ["ease-[cubic-bezier(0.1,0.2,0.3,1)]", "motion: cubic-bezier(0.1,0.2,0.3,1)"],
    ["[letter-spacing:2px]", "letter-spacing: 2px"],
    ["[color:#123456]", "color: #123456"]
  ]);
});

describe("level 2: prefixes and modifiers", () => {
  check(inClass, [
    ["md:hover:!-mt-[7px]", "spacing: 7px"],
    ["dark:bg-[#111111]", "color: #111111"],
    ["tablet:text-[14px]", "font-size: 14px"],
    ["-top-[6px]", "inset: 6px"],
    ["p-[7px]!", "spacing: 7px"],
    ["bg-black/40", "color: bg-black/40"],
    ["bg-black/[0.35]", "color: bg-black/[0.35]"],
    ["bg-[#0c77da]/50", "color: #0c77da"],
    ["data-[state=open]:p-[7px]", "spacing: 7px"],
    ["has-[>button]:ml-[-0.45rem]", "spacing: -0.45rem"],
    ["[&_svg]:text-[14px]", "font-size: 14px"],
    ["group-hover:focus-visible:rounded-[5px]", "radius: 5px"]
  ]);
});

describe("level 3: class helpers", () => {
  check(found, [
    [`cn("p-[7px]", open && "text-[14px]")`, "spacing: 7px", "font-size: 14px"],
    [`cn({ "p-[7px]": open })`, "spacing: 7px"],
    [`cn(["shadow"])`, "shadow: shadow"],
    [`<A className={open ? "p-[7px]" : "p-[9px]"} />`, "spacing: 7px", "spacing: 9px"],
    [`<A contentClassName="p-[7px]" />`, "spacing: 7px"],
    [
      `cva("p-[1px]", {
        variants: { size: { sm: "text-[14px]", md: ["rounded-[5px]"] } },
        compoundVariants: [{ size: "sm", className: "bg-[#123456]" }],
        defaultVariants: { size: "sm" }
      })`,
      "spacing: 1px",
      "font-size: 14px",
      "radius: 5px",
      "color: #123456"
    ]
  ]);
});

describe("level 4: tokens and literals together", () => {
  check(inClass, [
    ["p-[calc(24px+var(--spacing-8))]", "spacing: calc(24px+var(--spacing-8))"],
    ["rounded-[calc(var(--radius)-5px)]", "radius: calc(var(--radius)-5px)"],
    [
      "shadow-[var(--shadow-elevation-sm),0_24px_64px_rgba(0,0,0,0.10)]",
      "shadow: var(--shadow-elevation-sm),0 24px 64px rgba(0,0,0,0.10)"
    ],
    [
      "shadow-[inset_0_-2px_0_0_var(--color-border-focus)]",
      "shadow: inset 0 -2px 0 0 var(--color-border-focus)"
    ],
    [
      "bg-[linear-gradient(#111111,var(--color-primary-500),#222222)]",
      "color: #111111",
      "color: #222222"
    ],
    ["p-[calc(var(--spacing-8)*2)]"],
    ["p-[calc(100%-var(--spacing-24))]"],
    ["rounded-[calc(var(--radius-2xl)*2)]"],
    ["shadow-[var(--shadow-elevation-1),var(--shadow-elevation-2)]"],
    ["bg-[color-mix(in_srgb,currentColor_32%,transparent)]"],
    ["bg-[rgb(var(--brand)/40%)]"]
  ]);
});

describe("level 5: values written away from where they are used", () => {
  check(found, [
    [`const sizes = { sm: "p-[7px]", md: "text-body-md" };`, "spacing: 7px"],
    [`const panel = { padding: "7px" }; <A style={panel} />`, "spacing: 7px"],
    [`const panel = { color: "#123456" }; <A style={panel} />`, "color: #123456"],
    [`const panel: CSSProperties = { fontSize: 14 };`, "font-size: 14px"],
    [`const panel = { borderRadius: 5 } satisfies React.CSSProperties;`, "radius: 5px"],
    [`const series = ["#0057D8", "rgb(1, 2, 3)"];`, "color: #0057D8", "color: rgb(1, 2, 3)"]
  ]);
});

describe("level 6: values built at runtime", () => {
  check(found, [
    ["<A className={`p-[${size}px]`} />", "spacing: ${…}px"],
    ["<A className={`flex ${open} text-[14px]`} />", "font-size: 14px"],
    ["<A className={`p-4 ${open ? 'p-[7px]' : ''}`} />", "spacing: 7px"],
    ["<A style={{ padding: `${size}px` }} />", "spacing: ${…}px"],
    ["<A className={`p-[var(--spacing-${gap})]`} />"],
    ["<A className={`p-[${size}]`} />"],
    ["<A className={`text-${size}`} />"],
    ["<A style={{ padding: size }} />"]
  ]);
});

describe("level 7: looks hardcoded, but is not", () => {
  check(found, [
    [`// p-[7px] #123456\n/* text-[14px] */ const a = 1;`],
    [`<A className="[&_line[stroke='#ccc']]:stroke-border" />`],
    [`<A href="#add" />`],
    [`<A href="#123456" />`],
    [`const anchor = "#facade";`],
    [`<A fill="url(#a1b2c3)" />`],
    [`<p>Use p-[7px] and #123456</p>`],
    [`const text = "The shadow is black, with a red border.";`],
    [`const text = "Issue #1234 is fixed";`],
    [`import a from "./p-[7px]";`],
    [`type Size = "p-[7px]";`],
    [`<A color="black" title="white" />`, "color: black"]
  ]);
  check(inClass, [
    ["text-blue-700"],
    ["bg-red-500/40"],
    ["p-4 gap-2 h-8 -mt-1 inset-0 top-1/2"],
    ["p-[0] m-[0px] mx-auto top-[auto] p-[inherit]"],
    ["bg-transparent text-current border-inherit bg-[transparent] fill-[currentColor]"],
    ["w-[320px] max-w-[60ch] size-[18px] h-[100%]"],
    ["border-[1.5px] ring-[3px] outline-offset-[3.5px]"],
    ["left-[50%] translate-x-[-50%] translate-y-[2px] top-[60%]"],
    ["p-[var(--spacing-16)] p-[--spacing-16] text-[length:var(--text-body-md-size)]"],
    ["leading-none tracking-tight"],
    ["shadow-none duration-0 delay-0 rounded-lg rounded-full"]
  ]);
});

describe("style objects and SVG attributes", () => {
  check(inStyle, [
    [`color: "red"`, "color: red"],
    [`background: "#fff"`, "color: #fff"],
    [`fontSize: 14`, "font-size: 14px"],
    [`lineHeight: 1.5`, "line-height: 1.5"],
    [`letterSpacing: "0.5px"`, "letter-spacing: 0.5px"],
    [`marginTop: -4`, "spacing: -4px"],
    [`padding: "0 16px"`, "spacing: 0 16px"],
    [`top: open ? 6 : 0`, "inset: 6px"],
    [`borderRadius: "8px"`, "radius: 8px"],
    [`boxShadow: "0 1px 2px black"`, "shadow: 0 1px 2px black"],
    [`transition: "opacity 200ms"`, "motion: opacity 200ms"],
    [`...(open && { gap: 3 })`, "spacing: 3px"],
    [`"--brand": "#123456"`, "color: #123456"],
    [`border: "1px solid var(--color-border-default)"`],
    [`width: 320, opacity: 0.5, zIndex: 5, margin: 0, padding: "auto"`],
    [`color: "var(--color-text-body)", gap: "var(--spacing-8)"`]
  ]);
  check(found, [
    [`<path fill="#123456" stroke="white" />`, "color: #123456", "color: white"],
    [`<path fill="none" stroke="currentColor" />`]
  ]);
});

describe("unusual input", () => {
  // A pattern that reads the same text again and again needs minutes for these.
  const long = 100_000;
  for (const part of [
    "url(",
    "var(",
    "rgb(",
    "rgb(var(",
    "cubic-bezier(",
    "9",
    ".9",
    ",",
    "-",
    "[",
    "a-",
    "#f"
  ]) {
    it(`stays fast when "${part}" repeats`, () => {
      const text = part.repeat(long / part.length);
      const start = performance.now();
      for (const name of [
        `bg-[${text}]`,
        `p-[${text}]`,
        `shadow-[1px${text}]`,
        `ease-[${text}]`,
        text
      ])
        found(
          `<A className=${JSON.stringify(name)} style={{ padding: ${JSON.stringify(text)} }} />`
        );
      const time = performance.now() - start;
      assert.ok(time < 2000, `${Math.round(time)} ms`);
    });
  }
  it("stays fast with many spaces", () => {
    const start = performance.now();
    found(`<A style={{ boxShadow: "1px${" ".repeat(long)}#123456" }} />`);
    assert.ok(performance.now() - start < 2000);
  });
});

describe("the token map", () => {
  const { tokens } = JSON.parse(readFileSync(tokenMap, "utf8"));

  it("has no class that the rule rejects", () => {
    const classes = tokens.flatMap(({ tailwind = [], tailwindArbitrary }) => [
      ...tailwind.flatMap((entry) => entry.classes),
      ...(tailwindArbitrary ? [tailwindArbitrary] : [])
    ]);
    assert.ok(classes.length > 1000, `only ${classes.length} classes`);
    assert.deepEqual(inClass(classes.join(" ")), []);
  });

  it("has no variable that the rule rejects", () => {
    const list = tokens.map(({ cssVariable }) => `p-[var(${cssVariable})]`);
    assert.deepEqual(inClass(list.join(" ")), []);
  });

  it("gives a clear error when it is missing", () => {
    assert.throws(
      () => lint("const a = 1;", { tokenMap: "nowhere/token-map.json" }),
      /The Lumen token map is missing: .*pnpm build/s
    );
  });
});

describe("messages", () => {
  const message = (name) => lint(`<div className="${name}" />`)[0].message;

  it("name exact typography classes", () => {
    assert.match(
      message("text-[14px]"),
      /^Hardcoded font size "14px"\. Use a Lumen typography class.*Exact matches: text-body-sm, /
    );
  });
  it("write the class to use, with its prefix and sign", () => {
    assert.match(message("pl-[16px]"), /Exact matches: pl-\[var\(--spacing-16\)\], /);
    assert.match(message("-mt-[8px]"), /Exact match(?:es)?: -mt-\[var\(--spacing-8\)\]/);
    assert.match(message("mt-[-8px]"), /Exact match(?:es)?: -mt-\[var\(--spacing-8\)\]/);
    assert.match(message("rounded-t-[8px]"), /Exact match: rounded-t-lg\./);
    assert.match(message("duration-200"), /Exact match: duration-\[var\(--duration-moderate\)\]\./);
  });
  it("compare values, not spelling", () => {
    assert.match(message("p-[1rem]"), /Exact matches: p-\[var\(--spacing-16\)\]/);
    assert.match(message("duration-[0.2s]"), /--duration-moderate/);
    assert.match(message("shadow-[0_2px_4px_rgba(0,0,0,.04)]"), /--shadow-elevation-1/);
  });
  it("never offer a near value", () => {
    const text = message("p-[7.5px]");
    assert.match(text, /No Lumen token matches exactly\. Do not use a near value/);
    assert.doesNotMatch(text, /--spacing-/);
  });
  it("put general meaning before the palette, and the palette before one component", () => {
    const named = message("bg-[#ffffff]").match(/Exact matches: ([^,]+)/)[1];
    assert.doesNotMatch(named, /button|app-shell|-\d+$/);
  });
  it("do not call a token exact when it changes with the theme", () => {
    const varying = JSON.parse(readFileSync(tokenMap, "utf8")).tokens.filter(
      ({ category, values }) => category === "color" && values.dark && values.dark !== values.light
    );
    for (const { cssVariable, values, tailwind } of varying) {
      if (!/^#[0-9a-f]{6}$/i.test(values.light)) continue;
      const text = message(`bg-[${values.light}]`);
      const exact = text.match(/Exact match(?:es)?: ([^.]*)/)?.[1].split(", ") ?? [];
      assert.ok(!exact.includes(`bg-${tailwind[0].key}`), `${cssVariable}: ${text}`);
    }
  });
});
