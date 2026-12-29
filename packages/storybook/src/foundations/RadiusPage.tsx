import type { ReactNode } from "react";
import { radius } from "@lumen/tokens";
import { Badge, Button, Checkbox, Kbd } from "@lumen/ui";
import {
  CODE,
  CodeExamples,
  CopyButton,
  FoundationPage,
  MUTED,
  RULE,
  SAMPLE,
  Section,
  TABLE_HEAD
} from "./FoundationPage";

type Step = "none" | "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "pill";

const FILL = "bg-[var(--color-background-subtle)]";
const BOX = "border border-[var(--color-border-strong)] bg-[var(--color-background-default)]";

const STEPS: { step: Step; use: string; example: ReactNode }[] = [
  {
    step: "none",
    use: "Full-width bands and edges that touch the screen",
    example: <span className={`block h-[var(--spacing-24)] w-[var(--spacing-140)] ${FILL}`} />
  },
  {
    step: "xs",
    use: "Checkboxes and other tiny marks",
    example: <Checkbox defaultChecked aria-label="Checkbox example" />
  },
  { step: "sm", use: "Keyboard keys and menu items", example: <Kbd>Ctrl K</Kbd> },
  {
    step: "md",
    use: "Tooltips and menus",
    example: (
      <span className="inline-block rounded-md bg-[var(--color-background-inverse)] px-[var(--spacing-12)] py-[var(--spacing-6)] text-label-md text-[var(--color-text-inverse)]">
        Copy link
      </span>
    )
  },
  {
    step: "lg",
    use: "Cards, alerts and tables",
    example: <Box className="h-[var(--spacing-48)] rounded-lg" />
  },
  { step: "xl", use: "Button and Input", example: <Button>Save changes</Button> },
  {
    step: "2xl",
    use: "Large panels, such as an empty state",
    example: <Box className="h-[var(--spacing-64)] rounded-2xl" />
  },
  {
    step: "3xl",
    use: "The largest surfaces. No component uses it yet",
    example: <Box className="h-[var(--spacing-80)] rounded-3xl" />
  },
  {
    step: "pill",
    use: "Badges and status labels",
    example: <Badge status="light-blue">New</Badge>
  }
];

function Box({ className }: { className: string }) {
  return <span className={`block w-[var(--spacing-140)] ${BOX} ${className}`} />;
}

function sizeOf(step: Step) {
  const { value } = radius[step];
  return step === "pill" ? "Full" : value === 0 ? "0" : `${value} px`;
}

/** The Radius page: every corner size, what uses it, and how to nest two of them. */
export function RadiusPage() {
  return (
    <FoundationPage
      title="Radius"
      lead="How round a corner is. Small parts get small corners; larger surfaces get rounder ones."
    >
      <ul className="mt-[var(--spacing-40)] grid grid-cols-3 gap-[var(--spacing-20)] pane-tablet:grid-cols-9">
        {STEPS.map(({ step }) => (
          <li key={step}>
            <span
              className={`block aspect-square w-full border border-[var(--color-text-secondary)] ${FILL}`}
              style={{ borderRadius: `var(--radius-${step})` }}
            />
            <span className="mt-[var(--spacing-12)] block font-mono text-body-sm font-bold">
              {step}
            </span>
            <span className={`block text-body-sm ${MUTED}`}>{sizeOf(step)}</span>
          </li>
        ))}
      </ul>

      <Section title="Choose a radius">
        <RadiusTable />
        <p className={`mt-[var(--spacing-24)] text-body-sm ${MUTED}`}>
          Two more sizes have similar names: <code className={CODE}>xxl</code> is {radius.xxl.value}{" "}
          px, for dialogs, and <code className={CODE}>xxxl</code> is {radius.xxxl.value} px, for
          upload areas. They are not <code className={CODE}>2xl</code> and{" "}
          <code className={CODE}>3xl</code>.
        </p>
      </Section>

      <Section title="Corners inside corners">
        <p className={`mt-[var(--spacing-8)] text-body-md ${MUTED}`}>
          Inner radius = outer radius minus the gap between them. For a 16 px panel with an 8 px
          gap, use 8 px inside. Shown at double size.
        </p>
        <div className="mt-[var(--spacing-24)] grid gap-[var(--spacing-20)] pane-desktop:grid-cols-2">
          <Nested
            title="Do"
            inner="lg"
            text="2xl outside, lg inside. The gap stays even around the corner."
          />
          <Nested title="Don’t" inner="2xl" text="2xl on both. The gap swells at the corner." />
        </div>
      </Section>

      <Section title="How to use a radius">
        <CodeExamples
          examples={[
            { title: "Tailwind class", code: ['<div className="', "rounded-lg", '">'] },
            { title: "CSS", code: ["border-radius: ", "var(--radius-lg)", ";"] }
          ]}
        />
        <p className={`mt-[var(--spacing-24)] text-body-md ${MUTED}`}>
          Button and Input already include their {radius.button.value} px radius, so you don’t need
          to add a class.
        </p>
      </Section>
    </FoundationPage>
  );
}

function RadiusTable() {
  const wide = "hidden pane-tablet:table-cell";
  const cell = "py-[var(--spacing-12)] pr-[var(--spacing-16)] text-left";
  return (
    <table
      aria-label="Radius classes"
      className="mt-[var(--spacing-24)] w-full border-collapse text-body-md"
    >
      <thead>
        <tr className={`border-b ${RULE}`}>
          <th scope="col" className={TABLE_HEAD}>
            Class
          </th>
          {["Size", "Use for", "Example"].map((name) => (
            <th key={name} scope="col" className={`${TABLE_HEAD} ${wide}`}>
              {name}
            </th>
          ))}
          <th scope="col" className={TABLE_HEAD}>
            <span className="sr-only">Copy</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {STEPS.map(({ step, use, example }) => (
          <tr key={step} className={`border-b ${RULE}`}>
            <th scope="row" className={`${cell} font-normal`}>
              <span className="block font-semibold">rounded-{step}</span>
              <code className={`block font-mono text-body-xs ${MUTED}`}>--radius-{step}</code>
              <span className="block pane-tablet:hidden">
                <span className={`block text-body-sm ${MUTED}`}>
                  {sizeOf(step)} · {use}
                </span>
                <span className="mt-[var(--spacing-12)] block">{example}</span>
              </span>
            </th>
            <td className={`${cell} ${wide} whitespace-nowrap`}>{sizeOf(step)}</td>
            <td className={`${cell} ${wide} ${MUTED}`}>{use}</td>
            <td className={`${cell} ${wide}`}>{example}</td>
            <td className="py-[var(--spacing-12)] text-right align-top pane-tablet:align-middle">
              <CopyButton text={`rounded-${step}`} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A 16 px corner around another corner, at double size so that the gap is easy to see. */
function Nested({ title, inner, text }: { title: string; inner: Step; text: string }) {
  return (
    <div className={`${SAMPLE} flex flex-wrap items-center gap-[var(--spacing-24)]`}>
      <div
        aria-hidden
        className="h-[var(--spacing-140)] w-[12rem] shrink-0 border border-[var(--color-text-secondary)] bg-[var(--color-background-default)] p-[var(--spacing-16)]"
        style={{ borderRadius: "calc(var(--radius-2xl) * 2)" }}
      >
        <div
          className="size-full bg-[var(--color-border-default)]"
          style={{ borderRadius: `calc(var(--radius-${inner}) * 2)` }}
        />
      </div>
      <div className="min-w-[10rem] flex-1">
        <h3 className="text-body-md font-semibold">{title}</h3>
        <p className={`mt-[var(--spacing-4)] text-body-sm ${MUTED}`}>{text}</p>
      </div>
    </div>
  );
}
