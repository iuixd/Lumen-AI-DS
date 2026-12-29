import type { CSSProperties } from "react";
import { colorPrimitives } from "@lumen/tokens";
import { CODE, FoundationPage, MUTED, Notice, PageLink, RULE } from "./FoundationPage";
import { checkered, contrastWithWhite } from "./color";

// A chosen list, not every group in the tokens: colors that belong to one
// component, such as `button`, are not palettes.
const GROUPS: { name: string; palettes: { family: string; use: string }[] }[] = [
  {
    name: "Brand",
    palettes: [{ family: "primary", use: "Lumen’s signature color, with an extra-light 25 step." }]
  },
  {
    name: "Neutrals",
    palettes: [
      { family: "neutral", use: "Pure gray, for text and surfaces." },
      { family: "lumen-gray", use: "Cool gray, for backgrounds and quiet borders." }
    ]
  },
  {
    name: "Hues",
    palettes: [
      { family: "blue", use: "Information and links." },
      { family: "light-blue", use: "Information." },
      { family: "red", use: "Errors and destructive actions." },
      { family: "orange", use: "Warnings." },
      { family: "green", use: "Success." },
      { family: "yellow", use: "Mostly badges." },
      { family: "teal", use: "Mostly badges." },
      { family: "purple", use: "Mostly badges." },
      { family: "deep-purple", use: "Mostly badges." },
      { family: "pink", use: "Mostly badges." }
    ]
  },
  {
    name: "Dark theme",
    palettes: [
      { family: "lumen-dark", use: "Surfaces, icons and separators." },
      { family: "nightshade", use: "Purple gray, for surfaces and text." }
    ]
  },
  {
    name: "Overlays",
    palettes: [{ family: "overlay", use: "Layers for hover, pressed, and behind dialogs." }]
  }
];

/** Still published for products that use them, but not for new work. */
const DEPRECATED = ["deep-purple.900-a30"];

const colors: Record<string, string> = colorPrimitives;

const stepsOf = (family: string) =>
  Object.keys(colors)
    .filter((key) => key.startsWith(`${family}.`) && !DEPRECATED.includes(key))
    .map((key) => key.slice(family.length + 1));

const cssColor = (family: string, step: string) => `var(--color-${family}-${step})`;

/** `lumen-dark` calls its 500 step "Default". */
const order = (step: string) => (step === "Default" ? 500 : Number(step));

const onColor = (contrast: number) =>
  contrast >= 4.5 ? "text-[var(--color-neutral-white)]" : "text-[var(--color-neutral-black)]";

/** The Palettes page: every palette as one strip, from light to dark. */
export function PalettesPage() {
  const example = contrastWithWhite(colors["primary.500"]);
  return (
    <FoundationPage
      title="Palettes"
      lead="The raw colors Lumen is made from. Each one stays the same in light and dark themes."
    >
      <Notice link={<PageLink id="foundations-color-roles--docs">Go to Color Roles</PageLink>}>
        <strong className="font-semibold">Building a product?</strong> Use a color role instead.
        Roles adapt to both themes; palette colors don’t.
      </Notice>

      <div
        className={`mt-[var(--spacing-24)] flex flex-col gap-[var(--spacing-12)] text-body-sm ${MUTED}`}
      >
        <p className="flex items-start gap-[var(--spacing-12)]">
          <span
            className={`shrink-0 rounded-[var(--radius-sm)] bg-[var(--color-primary-500)] px-[var(--spacing-8)] font-medium ${onColor(example)}`}
          >
            {example.toFixed(1)}
          </span>
          The number on each color is its contrast against white. Text needs at least 4.5; icons and
          borders need 3.
        </p>
        <p>
          In code, step 500 of primary is <code className={CODE}>bg-primary-500</code> or{" "}
          <code className={CODE}>var(--color-primary-500)</code>. Its 24% transparent version is{" "}
          <code className={CODE}>primary-500-a24</code>.
        </p>
      </div>

      {GROUPS.map(({ name, palettes }) => (
        <section key={name} aria-label={name} className="mt-[var(--spacing-64)]">
          <h2 className={`border-b pb-[var(--spacing-16)] text-headline-md tracking-tight ${RULE}`}>
            {name}
          </h2>
          {palettes.map(({ family, use }) => (
            <Palette key={family} family={family} use={use} />
          ))}
        </section>
      ))}
    </FoundationPage>
  );
}

function Palette({ family, use }: { family: string; use: string }) {
  const steps = stepsOf(family);
  const solid = steps
    .filter((step) => !Number.isNaN(order(step)))
    .sort((a, b) => order(a) - order(b));
  const rest = steps.filter((step) => !solid.includes(step));

  // "500-a8" and "white-a32" in a palette, "black-4" in overlay.
  const strips = new Map<string, { step: string; label: string }[]>();
  for (const step of rest) {
    const [, base, label] = /^(.+)-(a?\d+)$/.exec(step) ?? [step, "", step];
    const title = base ? `${base}, transparent` : "fixed";
    strips.set(title, [...(strips.get(title) ?? []), { step, label }]);
  }

  const rank = ([title]: [string, unknown]) =>
    title === "fixed" ? 2 : title.startsWith("white") ? 1 : 0;
  const sorted = [...strips].sort((a, b) => rank(a) - rank(b));

  return (
    <div className="mt-[var(--spacing-32)]">
      <div className="flex flex-wrap items-baseline gap-x-[var(--spacing-16)]">
        <h3 className="font-mono text-body-md font-bold">{family}</h3>
        <p className={`text-body-md ${MUTED}`}>{use}</p>
      </div>
      {solid.length > 0 && <Ramp family={family} steps={solid} />}
      <div className="mt-[var(--spacing-20)] flex flex-wrap gap-x-[var(--spacing-48)] gap-y-[var(--spacing-20)]">
        {sorted.map(([title, items]) => (
          <Strip key={title} title={title} family={family} items={items} />
        ))}
      </div>
    </div>
  );
}

/** One strip on a wide page. On a phone, one row for each step. */
function Ramp({ family, steps }: { family: string; steps: string[] }) {
  return (
    <ol
      aria-label={`${family} steps`}
      className="mt-[var(--spacing-12)] grid gap-y-[var(--spacing-8)] pane-tablet:grid-cols-[repeat(var(--steps),minmax(0,1fr))]"
      style={{ "--steps": steps.length } as CSSProperties}
    >
      {steps.map((step) => {
        const hex = colors[`${family}.${step}`];
        const contrast = contrastWithWhite(hex);
        return (
          <li
            key={step}
            className="group flex items-center gap-[var(--spacing-12)] pane-tablet:block"
          >
            <span
              className={`flex h-[var(--spacing-40)] w-[var(--spacing-80)] shrink-0 items-end border border-[var(--color-overlay-black-8)] p-[var(--spacing-8)] text-body-xs font-medium tabular-nums rounded-[var(--radius-md)] pane-tablet:rounded-none pane-tablet:h-[var(--spacing-80)] pane-tablet:w-full pane-tablet:border-x-0 pane-tablet:group-first:rounded-l-[var(--radius-lg)] pane-tablet:group-first:border-l pane-tablet:group-last:rounded-r-[var(--radius-lg)] pane-tablet:group-last:border-r ${onColor(contrast)}`}
              style={{ background: cssColor(family, step) }}
            >
              <span className="sr-only">Contrast </span>
              {contrast.toFixed(1)}
            </span>
            <span className="pane-tablet:mt-[var(--spacing-8)] pane-tablet:block">
              <span className="block text-body-sm font-semibold">{step}</span>
              <span className={`block font-mono text-body-xs ${MUTED}`}>{hex}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

const LIGHT = checkered("var(--color-neutral-white)", "var(--color-neutral-100)");
const DARK = checkered("var(--color-neutral-800)", "var(--color-neutral-600)");

/** See-through colors over a checkered ground: dark for white, so that it shows. */
function Strip({
  title,
  family,
  items
}: {
  title: string;
  family: string;
  items: { step: string; label: string }[];
}) {
  const ground = title.startsWith("white") ? DARK : LIGHT;
  return (
    <div className="flex flex-wrap gap-x-[var(--spacing-16)] gap-y-[var(--spacing-8)] text-body-sm">
      <p className={`pt-[var(--spacing-4)] pane-tablet:min-w-[7.5rem] ${MUTED}`}>{title}</p>
      <ol aria-label={`${family} ${title}`} className="flex flex-wrap gap-y-[var(--spacing-8)]">
        {items.map(({ step, label }) => (
          <li key={step} className="group min-w-[var(--spacing-48)]">
            <span
              className="block h-[var(--spacing-30)] border-y border-[var(--color-overlay-black-8)] group-first:rounded-l-[var(--radius-md)] group-first:border-l group-last:rounded-r-[var(--radius-md)] group-last:border-r"
              style={{
                background: `linear-gradient(${cssColor(family, step)}, ${cssColor(family, step)}), ${ground}`
              }}
            />
            <span
              className={`mt-[var(--spacing-4)] block pr-[var(--spacing-8)] text-body-xs ${MUTED}`}
            >
              {label}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
