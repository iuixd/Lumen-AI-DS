import type { ReactNode } from "react";
import { Badge, ExternalLinkIcon, TextLink, TriangleAlertIcon } from "@lumen/ui";
import type { KpiResult, KpiRow } from "../kpi-dashboard";
import { Status } from "./status";

export const MUTED = "text-[var(--color-text-muted)]";

export function formats(locale?: string) {
  const plain = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { style: "percent" });
  const signed = new Intl.NumberFormat(locale, {
    signDisplay: "exceptZero",
    maximumFractionDigits: 1
  });
  const signedPercent = new Intl.NumberFormat(locale, {
    style: "percent",
    signDisplay: "exceptZero",
    maximumFractionDigits: 1
  });
  // Records store UTC, so the reader's time zone must not move the day.
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const day = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC" });
  const amount = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  return {
    amount: (value: number) => amount.format(value),
    number: (value: number) => plain.format(value),
    percent: (value: number) => percent.format(value / 100),
    signed: (value: number) => signed.format(value),
    signedPercent: (value: number) => signedPercent.format(value / 100),
    date: (value: string | Date) => date.format(new Date(value)),
    day: (value: string | Date) => day.format(new Date(value))
  };
}
export type Formats = ReturnType<typeof formats>;

export const count = (result: KpiResult, format: Formats) =>
  result.of === undefined
    ? format.number(result.value ?? 0)
    : `${format.number(result.value ?? 0)} of ${format.number(result.of)}`;

/** What stands beside the number: its percentage, what it covers, or that it is an estimate. */
const note = (result: KpiResult, format: Formats) =>
  [
    result.of !== undefined && `(${format.percent(((result.value ?? 0) / result.of) * 100)})`,
    result.scope && `in ${result.scope}`,
    result.status === "estimated" && "(estimate)"
  ]
    .filter(Boolean)
    .join(" ");

export function Value({ result, format }: { result: KpiResult; format: Formats }) {
  if (result.status === "missing") return <Status value="missing" />;
  const text = note(result, format);
  return (
    <span className="tabular-nums">
      <span className="font-semibold text-[var(--color-text-primary)]">
        {count(result, format)}
      </span>
      {text && <span className={MUTED}> {text}</span>}
    </span>
  );
}

/** For a value that needs a look. "Pending" has another icon, because it means no evidence yet. */
export function Warning({ children }: { children: ReactNode }) {
  return (
    <Badge status="warning" size="md" showDot={false}>
      <TriangleAlertIcon aria-hidden className="size-[var(--spacing-14)] shrink-0" />
      {children}
    </Badge>
  );
}

export function Change({ row, format }: { row: KpiRow; format: Formats }) {
  const { change, isShare } = row;
  if (!change) return <span className={MUTED}>Nothing to compare</span>;
  if (change.direction === "same") return <span className={MUTED}>No change</span>;
  const amount = isShare
    ? `${format.signed(change.difference)} points`
    : [
        format.signed(change.difference),
        change.percent !== null && `(${format.signedPercent(change.percent)})`
      ]
        .filter(Boolean)
        .join(" ");
  return (
    <span className="inline-flex flex-wrap items-center gap-x-[var(--spacing-8)] tabular-nums">
      {amount}
      {change.direction === "better" ? (
        <Status value="pass" label="Better" />
      ) : (
        <Warning>Worse</Warning>
      )}
    </span>
  );
}

export function Target({ row, format }: { row: KpiRow; format: Formats }) {
  const { target } = row.definition;
  if (row.target === "none" || target === null) return <span className={MUTED}>Not set</span>;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-[var(--spacing-8)] tabular-nums">
      {row.isShare ? format.percent(target) : format.number(target)}
      {row.target === "met" && <Status value="pass" label="Met" />}
      {row.target === "not-met" && <Warning>Not met</Warning>}
      {row.target === "unknown" && <Status value="pending" label="Cannot tell" />}
    </span>
  );
}

export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <TextLink
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-[var(--spacing-24)] items-center gap-[var(--spacing-4)]"
    >
      {children}
      <ExternalLinkIcon aria-hidden className="size-[var(--spacing-12)] shrink-0" />
      <span className="sr-only">(opens GitHub in a new tab)</span>
    </TextLink>
  );
}
