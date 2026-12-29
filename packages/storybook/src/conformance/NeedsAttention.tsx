import { CircleCheckIcon, TextLink } from "@lumen/ui";
import { toneOf, type AttentionItem } from "../conformance-dashboard";
import { humanize, Status } from "./status";

const ROW =
  "flex flex-wrap items-center gap-x-[var(--spacing-12)] gap-y-[var(--spacing-4)] border-t border-[var(--color-border-default)] px-[var(--spacing-16)] py-[var(--spacing-8)] first:border-t-0";
const LINK =
  "ms-auto inline-flex min-h-[var(--spacing-24)] items-center whitespace-nowrap text-body-sm";
const LIMIT = 5;

export function NeedsAttention({
  items,
  awaitingManual,
  formatNumber,
  rowHref,
  onOpen,
  onShowAwaiting,
  onShowAll
}: {
  items: AttentionItem[];
  awaitingManual: number;
  formatNumber: (value: number) => string;
  rowHref: (id: string) => string;
  onOpen: (id: string) => void;
  onShowAwaiting: () => void;
  onShowAll: () => void;
}) {
  const frame =
    "rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-background-default)]";

  if (items.length === 0 && awaitingManual === 0)
    return (
      <p
        className={`flex items-center gap-[var(--spacing-8)] p-[var(--spacing-16)] text-body-sm text-[var(--color-text-primary)] ${frame}`}
      >
        <CircleCheckIcon
          aria-hidden
          className="size-[var(--size-icon-md)] shrink-0 text-[var(--color-text-success)]"
        />
        All clear. No component has pending or failing evidence.
      </p>
    );

  const hidden = items.length - LIMIT;
  return (
    <ul className={frame}>
      {awaitingManual > 0 && (
        <li className={ROW}>
          <span className="text-body-sm text-[var(--color-text-primary)]">
            <strong className="font-semibold tabular-nums">
              {formatNumber(awaitingManual)} {awaitingManual === 1 ? "component" : "components"}
            </strong>{" "}
            cannot be verified until manual accessibility testing is complete.
          </span>
          <TextLink
            href="#component-evidence"
            className={LINK}
            onClick={(event) => {
              event.preventDefault();
              onShowAwaiting();
            }}
          >
            Show in table
          </TextLink>
        </li>
      )}
      {items.slice(0, LIMIT).map((item) => (
        <li key={item.id} className={ROW}>
          <strong className="pane-tablet:min-w-[var(--spacing-120)] text-body-sm-w500 text-[var(--color-text-primary)]">
            {item.name}
          </strong>
          <span className="flex flex-wrap gap-[var(--spacing-8)]">
            {item.gaps.map((gap) => (
              <Status
                key={gap.key}
                value={toneOf(gap.status) === "fail" ? "fail" : "pending"}
                label={`${gap.label}: ${humanize(gap.status).toLocaleLowerCase()}`}
              />
            ))}
          </span>
          <TextLink
            href={rowHref(item.id)}
            className={LINK}
            onClick={(event) => {
              event.preventDefault();
              onOpen(item.id);
            }}
          >
            View<span className="sr-only"> {item.name} in the table</span>
          </TextLink>
        </li>
      ))}
      {hidden > 0 && (
        <li className={ROW}>
          <span className="text-body-sm text-[var(--color-text-muted)]">
            {formatNumber(hidden)} more
          </span>
          <TextLink
            href="#component-evidence"
            className={LINK}
            onClick={(event) => {
              event.preventDefault();
              onShowAll();
            }}
          >
            Show all {formatNumber(items.length)} in table
          </TextLink>
        </li>
      )}
    </ul>
  );
}
