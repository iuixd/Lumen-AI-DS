import {
  Badge,
  CheckIcon,
  CircleAlertIcon,
  CircleDashedIcon,
  FileTextIcon,
  MinusIcon
} from "@lumen/ui";
import { toneOf, type Tone } from "../conformance-dashboard";

const LABELS: Record<string, string> = {
  incomplete: "Scan only",
  "not-tested": "Not tested",
  "not-applicable": "Not applicable",
  missing: "No data",
  fail: "Fail"
};

export const humanize = (value: string) =>
  LABELS[value] ?? `${value.charAt(0).toUpperCase()}${value.slice(1)}`.replace(/-/g, " ");

/** Bar and legend colors. Each has at least 3:1 contrast with the panel in both themes. */
export const TONE_FILL: Record<Tone, string> = {
  good: "bg-[var(--color-status-success)]",
  recorded: "bg-[var(--color-icon-secondary)]",
  pending: "bg-[var(--color-text-warning)]",
  fail: "bg-[var(--color-status-error)]",
  "not-applicable": "bg-transparent"
};

const ICON = "size-[var(--size-icon-sm)] shrink-0";

/**
 * Quiet icon and text for evidence that needs nothing; a tinted badge only for
 * pending and failing evidence, so those stand out.
 */
export function Status({ value, label }: { value: string; label?: string }) {
  const tone = toneOf(value);
  const text = label ?? humanize(value);
  if (tone === "pending" || tone === "fail")
    return (
      <Badge status={tone === "fail" ? "error" : "warning"} size="md" showDot={false}>
        {tone === "fail" ? (
          <CircleAlertIcon aria-hidden className="size-[var(--spacing-14)] shrink-0" />
        ) : (
          <CircleDashedIcon aria-hidden className="size-[var(--spacing-14)] shrink-0" />
        )}
        {text}
      </Badge>
    );
  return (
    <span className="inline-flex items-center gap-[var(--spacing-6)] text-body-sm text-[var(--color-text-muted)]">
      {tone === "good" && (
        <CheckIcon
          aria-hidden
          className={`${ICON} text-[var(--color-text-success)] forced-colors:text-[color:CanvasText]`}
        />
      )}
      {tone === "recorded" && <FileTextIcon aria-hidden className={ICON} />}
      {tone === "not-applicable" && <MinusIcon aria-hidden className={ICON} />}
      {text}
    </span>
  );
}
