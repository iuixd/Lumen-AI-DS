import type { CSSProperties, ReactNode } from "react";
import { colorPrimitives, opacity } from "@lumen/tokens";
import {
  CodeExamples,
  FoundationPage,
  MUTED,
  Notice,
  PageLink,
  RULE,
  Section,
  TABLE_HEAD
} from "./FoundationPage";
import { checkered, contrastWithWhite } from "./color";

type Step = Exclude<keyof typeof opacity, "_comment">;

// Keys that look like numbers come in number order, from 0 to 100.
const STEPS = Object.keys(opacity).filter((key): key is Step => key !== "_comment");

const PALETTES = <PageLink id="foundations-palettes--docs">Palettes</PageLink>;
const COLOR_ROLES = <PageLink id="foundations-color-roles--docs">Color Roles</PageLink>;

const TASKS: { task: string; use: ReactNode; start: string }[] = [
  { task: "Fade something in or out", use: "Opacity", start: "--opacity-0, --opacity-100" },
  { task: "Show an item being dragged", use: "Opacity", start: "--opacity-60" },
  { task: "Tint a background", use: PALETTES, start: "primary-500-a8" },
  { task: "Dim the page behind a dialog", use: COLOR_ROLES, start: "modal.overlay" },
  { task: "Make text quieter", use: COLOR_ROLES, start: "text.secondary" },
  { task: "Show a disabled control", use: COLOR_ROLES, start: "background.disabled" }
];

/** The Opacity page: every step, when not to use one, and what it does to contrast. */
export function OpacityPage() {
  return (
    <FoundationPage
      title="Opacity"
      lead="Twelve steps from invisible to solid. Opacity fades a whole element, including everything inside it."
    >
      <Notice link={<PageLink id="foundations-palettes--docs">Go to Palettes</PageLink>}>
        <strong className="font-semibold">Not used yet.</strong> No Lumen component uses these
        tokens. For a see-through color, use a palette step instead.
      </Notice>

      <Scale />

      <Section title="Opacity or a see-through color?">
        <p className={`mt-[var(--spacing-8)] text-body-md ${MUTED}`}>
          Both let the background show. Only one keeps the text readable.
        </p>
        <div className="mt-[var(--spacing-24)] grid gap-[var(--spacing-24)] pane-tablet:grid-cols-2">
          <Comparison
            title="Opacity fades everything"
            text="The text fades with the card and gets harder to read."
            card={{ background: "var(--color-primary-200)", opacity: "var(--opacity-40)" }}
          />
          <Comparison
            title="A see-through color fades only the fill"
            text="The background shows through and the text stays solid."
            card={{ background: "var(--color-primary-500-a24)" }}
          />
        </div>
      </Section>

      <Section title="What to use">
        <TaskTable />
      </Section>

      <Section title="Check contrast">
        <p className={`mt-[var(--spacing-8)] text-body-md ${MUTED}`}>
          Fading text lowers its contrast. Normal text needs at least 4.5 against its background.
        </p>
        <Contrast />
      </Section>

      <Section title="How to use a step">
        <CodeExamples
          examples={[
            {
              title: "Tailwind class",
              code: ['<div className="', "opacity-[var(--opacity-60)]", '">']
            },
            { title: "CSS", code: ["opacity: ", "var(--opacity-60)", ";"] }
          ]}
        />
      </Section>
    </FoundationPage>
  );
}

const GROUND = checkered("var(--color-neutral-white)", "var(--color-lumen-gray-200)");

function Scale() {
  return (
    <ol
      aria-label="Opacity steps"
      className="mt-[var(--spacing-40)] grid grid-cols-4 gap-y-[var(--spacing-20)] pane-tablet:grid-cols-12"
    >
      {STEPS.map((step) => (
        <li key={step} className="group">
          <span
            className="block h-[var(--spacing-80)] overflow-hidden pane-tablet:group-first:rounded-l-lg pane-tablet:group-last:rounded-r-lg"
            style={{ background: GROUND }}
          >
            <span
              className="block size-full bg-[var(--color-primary-500)]"
              style={{ opacity: `var(--opacity-${step})` }}
            />
          </span>
          <span className="mt-[var(--spacing-12)] block text-body-md font-semibold">{step}</span>
          <span className={`block text-body-sm ${MUTED}`}>{opacity[step].value}</span>
        </li>
      ))}
    </ol>
  );
}

const STRIPES =
  "repeating-linear-gradient(135deg, var(--color-lumen-gray-50) 0 var(--spacing-20), var(--color-lumen-gray-200) var(--spacing-20) var(--spacing-40))";

/** The same card twice. It is light in both themes, so that the two stay comparable. */
function Comparison({ title, text, card }: { title: string; text: string; card: CSSProperties }) {
  return (
    <figure>
      <div
        aria-hidden
        className="flex items-center justify-center rounded-lg px-[var(--spacing-16)] py-[var(--spacing-48)]"
        style={{ background: STRIPES }}
      >
        <div
          className="w-full max-w-[20rem] rounded-2xl p-[var(--spacing-24)] text-[var(--color-neutral-black)]"
          style={card}
        >
          <p className="text-headline-sm">3 updates ready</p>
          <p className="text-body-md">Review before publishing</p>
        </div>
      </div>
      <figcaption className="mt-[var(--spacing-16)] text-body-md">
        <span className="block font-semibold">{title}</span>
        <span className={MUTED}>{text}</span>
      </figcaption>
    </figure>
  );
}

function TaskTable() {
  const wide = "hidden pane-tablet:table-cell";
  const cell = "py-[var(--spacing-16)] pr-[var(--spacing-16)] text-left";
  return (
    <table
      aria-label="What to use"
      className="mt-[var(--spacing-24)] w-full border-collapse text-body-md"
    >
      <thead>
        <tr className={`border-b ${RULE}`}>
          <th scope="col" className={TABLE_HEAD}>
            To do this
          </th>
          <th scope="col" className={TABLE_HEAD}>
            Use
          </th>
          <th scope="col" className={`${TABLE_HEAD} ${wide}`}>
            Start with
          </th>
        </tr>
      </thead>
      <tbody>
        {TASKS.map(({ task, use, start }) => (
          <tr key={task} className={`border-b ${RULE}`}>
            <th scope="row" className={`${cell} font-normal`}>
              {task}
              <code className={`block font-mono text-body-xs pane-tablet:hidden ${MUTED}`}>
                {start}
              </code>
            </th>
            <td className={`${cell} font-semibold`}>{use}</td>
            <td className={`${cell} ${wide} ${MUTED}`}>
              <code className="font-mono text-body-sm">{start}</code>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The color that a faded color looks like on white. */
function onWhite(hex: string, alpha: number) {
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
  return `#${channels
    .map((channel) => Math.round(channel * alpha + 255 * (1 - alpha)))
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`;
}

/** Body text on white in both themes, because the numbers are for those two colors. */
function Contrast() {
  const steps: Step[] = ["100", "80", "60", "40"];
  return (
    <ul className="mt-[var(--spacing-24)] grid grid-cols-1 gap-[var(--spacing-24)] rounded-lg border border-[var(--color-lumen-gray-200)] bg-[var(--color-neutral-white)] p-[var(--spacing-24)] text-[var(--color-neutral-700)] pane-tablet:grid-cols-2 pane-desktop:grid-cols-4">
      {steps.map((step) => {
        const contrast = contrastWithWhite(
          onWhite(colorPrimitives["neutral.700"], opacity[step].value)
        );
        return (
          <li key={step}>
            {/* A color and not a text: the faint ones would be a text that people cannot read. */}
            <div
              aria-hidden
              className="h-[var(--spacing-48)] rounded-lg bg-[var(--color-neutral-700)]"
              style={{ opacity: `var(--opacity-${step})` }}
            />
            <p className="mt-[var(--spacing-8)] text-body-sm">
              {step === "100" ? "Full color" : `--opacity-${step}`}
            </p>
            <p className="text-body-sm font-semibold">
              {contrast.toFixed(1)} {contrast >= 4.5 ? "passes" : "fails"}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
