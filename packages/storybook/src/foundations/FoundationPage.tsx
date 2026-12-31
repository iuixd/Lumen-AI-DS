import { useEffect, useState, type ReactNode } from "react";
import { CheckIcon, CopyIcon, IconButton } from "@lumen/ui";
import { addons } from "storybook/internal/preview-api";

// @lumen/ui does not load Space Mono, so only these pages do.
export const SPACE_MONO = "https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&display=swap";

export const MUTED = "text-[var(--color-text-secondary)]";
export const ACCENT = "text-[color:var(--color-text-link)]";
export const CODE = `font-mono ${ACCENT}`;
export const RULE = "border-[var(--color-border-default)]";
export const SAMPLE =
  "rounded-[var(--radius-lg)] bg-[var(--color-lumen-gray-50)] p-[var(--spacing-24)] pane-tablet:p-[var(--spacing-32)] [[data-theme=dark]_&]:bg-[var(--color-background-raised)]";
export const TABLE_HEAD = `pb-[var(--spacing-12)] pr-[var(--spacing-16)] text-left text-body-sm-w500 ${MUTED}`;

/** The frame of a full-page Foundations page: a title, one line of help, and the content. */
export function FoundationPage({
  title,
  lead,
  children
}: {
  title: string;
  lead: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-[var(--color-background-default)] font-interface text-[var(--color-text-primary)] [container:pane/inline-size] [[data-theme=dark]_&]:bg-transparent">
      <link rel="stylesheet" href={SPACE_MONO} />
      <main className="mx-auto w-full max-w-[1240px] px-[var(--spacing-16)] py-[var(--spacing-40)] pane-tablet:px-[var(--spacing-40)] pane-tablet:py-[var(--spacing-64)]">
        <h1 className="lumen-page-title">{title}</h1>
        <p className={`mt-[var(--spacing-12)] text-body-md ${MUTED}`}>{lead}</p>
        {children}
      </main>
    </div>
  );
}

/** Copies a name. The check mark shows for two seconds; screen readers hear the result. */
export function CopyButton({ text }: { text: string }) {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);

  useEffect(() => {
    if (!result) return;
    const timer = window.setTimeout(() => setResult(null), 2000);
    return () => window.clearTimeout(timer);
  }, [result]);

  return (
    <span className="relative inline-flex">
      <IconButton
        variant="ghost"
        icon={result === "copied" ? <CheckIcon /> : <CopyIcon />}
        aria-label={`Copy ${text}`}
        title={`Copy ${text}`}
        className={MUTED}
        onClick={() =>
          navigator.clipboard.writeText(text).then(
            () => setResult("copied"),
            () => setResult("failed")
          )
        }
      />
      <span
        role="status"
        className={`pointer-events-none absolute right-0 top-full z-10 whitespace-nowrap bg-[var(--color-background-default)] text-body-xs ${MUTED}`}
      >
        {result && (result === "copied" ? "Copied" : "Could not copy")}
      </span>
    </span>
  );
}

/** A link to another Storybook page. A normal click changes the page without a reload. */
export function PageLink({ id, children }: { id: string; children: ReactNode }) {
  return (
    <a
      href={`./?path=/docs/${id}`}
      target="_top"
      className={`font-semibold underline underline-offset-4 ${ACCENT}`}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        addons.getChannel().emit("navigateUrl", `?path=/docs/${id}`);
      }}
    >
      {children}
    </a>
  );
}

/** One line of advice below the title, with a link to the page that it is about. */
export function Notice({ link, children }: { link: ReactNode; children: ReactNode }) {
  return (
    <div
      className={`mt-[var(--spacing-32)] flex flex-wrap items-baseline justify-between gap-x-[var(--spacing-24)] gap-y-[var(--spacing-8)] border-y py-[var(--spacing-16)] text-body-md ${RULE}`}
    >
      <p>{children}</p>
      {link}
    </div>
  );
}

/** The heading of a group of table rows, with one line about its use. */
export function GroupHeading({
  name,
  use,
  columns,
  first
}: {
  name: string;
  use: string;
  columns: number;
  first: boolean;
}) {
  return (
    <tr className={`border-b ${RULE}`}>
      <th
        scope="rowgroup"
        colSpan={columns}
        className={`pb-[var(--spacing-16)] text-left font-normal ${first ? "pt-[var(--spacing-32)]" : "pt-[var(--spacing-48)]"}`}
      >
        <span className="flex flex-wrap items-baseline gap-x-[var(--spacing-16)]">
          <span className="text-headline-md tracking-tight">{name}</span>
          <span className={MUTED}>{use}</span>
        </span>
      </th>
    </tr>
  );
}

/** Code samples side by side. `code` is the text before, the marked part, and the text after. */
export function CodeExamples({
  examples
}: {
  examples: { title: string; code: [string, string, string] }[];
}) {
  return (
    <div className="mt-[var(--spacing-24)] grid gap-[var(--spacing-20)] pane-tablet:grid-cols-2">
      {examples.map(({ title, code: [before, name, after] }) => (
        <div key={title} className={SAMPLE}>
          <h3 className="text-body-sm font-semibold">{title}</h3>
          <code className="mt-[var(--spacing-12)] block font-mono text-body-sm [overflow-wrap:anywhere]">
            {before}
            <span className={ACCENT}>{name}</span>
            {after}
          </code>
        </div>
      ))}
    </div>
  );
}

/** One part of a page, below its own heading. `use` is one line beside the heading. */
export function Section({
  title,
  use,
  children
}: {
  title: string;
  use?: string;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className="mt-[var(--spacing-64)]">
      <div className="flex flex-wrap items-baseline gap-x-[var(--spacing-16)]">
        <h2 className="text-headline-md tracking-tight">{title}</h2>
        {use && <p className={`text-body-md ${MUTED}`}>{use}</p>}
      </div>
      {children}
    </section>
  );
}
