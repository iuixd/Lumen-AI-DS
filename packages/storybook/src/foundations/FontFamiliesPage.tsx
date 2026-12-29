import type { ReactNode } from "react";
import { typography } from "@lumen/tokens";
import { Badge, Button, FormField, Input } from "@lumen/ui";
import {
  ACCENT,
  CODE,
  CopyButton,
  FoundationPage,
  MUTED,
  RULE,
  SAMPLE,
  TABLE_HEAD
} from "./FoundationPage";

type Token = keyof typeof typography.fontFamily;

/** The typeface comes first in each token; the rest are its fallbacks. */
const stack = (token: Token): readonly string[] => typography.fontFamily[token].value;
const nameOf = (token: Token) => `--font-${token}`;

const TOKENS: { token: Token; use: string }[] = [
  { token: "interface", use: "Product UI, controls and labels" },
  { token: "sans", use: "General sans-serif text" },
  { token: "brand", use: "Brand and marketing moments" },
  { token: "mono", use: "Code, tokens and IDs" },
  { token: "editorial", use: "Headings and long-form reading" }
];

const WEIGHTS: Record<number, string> = {
  400: "Regular",
  500: "Medium",
  600: "Semibold",
  700: "Bold"
};

/** The Font Families page: the tokens first, then one section for each typeface. */
export function FontFamiliesPage() {
  return (
    <FoundationPage
      title="Font Families"
      lead={
        <>
          Three typefaces, five tokens. Use <code className={CODE}>--font-interface</code> by
          default.
        </>
      }
    >
      <TokenTable />

      <Typeface
        tokens={["interface", "sans", "brand"]}
        description="Clear and compact, for everything people operate."
        weights={[400, 500, 600, 700]}
      >
        <form
          aria-label="Instrument Sans sample"
          className={`${SAMPLE} flex flex-wrap items-end justify-between gap-[var(--spacing-24)]`}
          onSubmit={(event) => event.preventDefault()}
        >
          <div className="w-full max-w-[320px]">
            <FormField
              label="Workspace name"
              htmlFor="workspace-name"
              hint="Visible to everyone on your team."
            >
              <Input id="workspace-name" defaultValue="Lumen production" />
            </FormField>
          </div>
          <div className="flex gap-[var(--spacing-12)]">
            <Button type="button" variant="ghost">
              Cancel
            </Button>
            <Button type="submit">Save changes</Button>
          </div>
        </form>
      </Typeface>

      <Typeface
        tokens={["mono"]}
        description="Fixed width, for text that must align or be copied."
        note="Not included in @lumen/ui/fonts.css, so load it in your product."
        weights={[400, 700]}
      >
        <pre
          className={`${SAMPLE} whitespace-pre-wrap font-mono text-body-sm [overflow-wrap:anywhere]`}
        >
          <b>.token-label</b>
          {" {\n  font-family: "}
          <span className={ACCENT}>var(--font-mono)</span>
          {";\n  font-variant-numeric: tabular-nums;\n}"}
        </pre>
      </Typeface>

      <Typeface
        tokens={["editorial"]}
        description="Warm and steady, for headings and sustained reading."
        weights={[400, 600, 700]}
      >
        <div className={`${SAMPLE} font-editorial`}>
          <p className="text-headline-md">Good defaults disappear</p>
          <p className="mt-[var(--spacing-12)] max-w-[60ch] text-body-md">
            A type system earns its place when nobody has to think about it. The right face is
            already there, set at a comfortable size, and the reader simply keeps going.
          </p>
        </div>
      </Typeface>
    </FoundationPage>
  );
}

function TokenTable() {
  const cell = "py-[var(--spacing-10)] pr-[var(--spacing-16)] text-left";
  const wide = "hidden pane-tablet:table-cell";
  return (
    <table
      aria-label="Font tokens"
      className="my-[var(--spacing-40)] w-full border-collapse text-body-md"
    >
      <thead>
        <tr className={`border-b ${RULE}`}>
          <th scope="col" className={TABLE_HEAD}>
            Token
          </th>
          <th scope="col" className={`${TABLE_HEAD} ${wide}`}>
            Typeface
          </th>
          <th scope="col" className={TABLE_HEAD}>
            Use for
          </th>
          <th scope="col" className={TABLE_HEAD}>
            <span className="sr-only">Copy</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {TOKENS.map(({ token, use }) => {
          const typeface = (
            <span style={{ fontFamily: `var(${nameOf(token)})` }}>{stack(token)[0]}</span>
          );
          return (
            <tr key={token} className={`border-b ${RULE}`}>
              <th scope="row" className={`${cell} font-normal`}>
                <span className="flex flex-wrap items-center gap-x-[var(--spacing-12)] gap-y-[var(--spacing-4)]">
                  <code className="font-mono text-body-sm">{nameOf(token)}</code>
                  {token === "interface" && <Badge status="light-blue">Default</Badge>}
                </span>
                <span className="block text-body-sm pane-tablet:hidden">{typeface}</span>
              </th>
              <td className={`${cell} ${wide}`}>{typeface}</td>
              <td className={`${cell} ${MUTED}`}>{use}</td>
              <td className="py-[var(--spacing-10)] text-right">
                <CopyButton text={nameOf(token)} />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function Typeface({
  tokens,
  description,
  note,
  weights,
  children
}: {
  tokens: [Token, ...Token[]];
  description: string;
  note?: string;
  weights: number[];
  children: ReactNode;
}) {
  const [name, ...fallbacks] = stack(tokens[0]);
  const fontFamily = `var(${nameOf(tokens[0])})`;
  const small = `text-body-xs ${MUTED}`;
  return (
    <section
      aria-label={name}
      className="grid gap-x-[var(--spacing-64)] gap-y-[var(--spacing-32)] border-t border-[var(--color-border-default)] py-[var(--spacing-40)] first-of-type:border-t-0 pane-desktop:grid-cols-[minmax(0,3fr)_minmax(0,5fr)] pane-desktop:py-[var(--spacing-64)]"
    >
      <div>
        <h2 className="text-headline-md tracking-tight">{name}</h2>
        <p className={`mt-[var(--spacing-8)] text-body-md ${MUTED}`}>{description}</p>
        <p
          aria-hidden
          className="my-[var(--spacing-32)] text-[length:var(--spacing-140)] leading-none"
          style={{ fontFamily }}
        >
          Aa
        </p>
        <ul className="flex flex-col gap-[var(--spacing-6)] text-body-sm">
          {tokens.map((token) => (
            <li key={token}>
              <code className={CODE}>{nameOf(token)}</code>
            </li>
          ))}
        </ul>
        <p className={`mt-[var(--spacing-12)] ${small}`}>Falls back to {fallbacks.join(", ")}</p>
        {note && <p className={`mt-[var(--spacing-4)] ${small}`}>{note}</p>}
      </div>

      <div className="flex min-w-0 flex-col gap-[var(--spacing-32)]">
        <p
          aria-label="Letters, numbers, and symbols"
          role="img"
          className="text-[length:var(--text-headline-md-size)] leading-normal [overflow-wrap:anywhere] pane-tablet:text-[length:var(--text-headline-lg-size)]"
          style={{ fontFamily }}
        >
          ABCDEFGHIJKLMNOPQRSTUVWXYZ
          <br />
          abcdefghijklmnopqrstuvwxyz
          <br />
          {"0123456789 & @ # % ? ! ( ) {\u00a0}"}
        </p>
        <ul className="flex flex-wrap gap-x-[var(--spacing-40)] gap-y-[var(--spacing-16)]">
          {weights.map((weight) => (
            <li key={weight}>
              <span className="block text-body-lg" style={{ fontFamily, fontWeight: weight }}>
                {WEIGHTS[weight]}
              </span>
              <span className={small}>{weight}</span>
            </li>
          ))}
        </ul>
        {children}
      </div>
    </section>
  );
}
