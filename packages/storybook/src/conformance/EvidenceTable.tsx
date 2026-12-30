import { Fragment, forwardRef } from "react";
import {
  Button,
  ChevronDownIcon,
  ChevronUpIcon,
  ChevronsUpDownIcon,
  cn,
  EmptyState,
  TableBody,
  TableHead,
  TableHeader,
  TableRow
} from "@lumen/ui";
import {
  attentionItems,
  EVIDENCE_COLUMNS,
  statusOf,
  type RegistryComponent,
  type Sort,
  type SortKey
} from "../conformance-dashboard";
import { EvidenceDetail } from "./EvidenceDetail";
import { humanize, Status } from "./status";
import { Cell, DetailRow, FOCUS, LINE, NARROW, RowHeader, SURFACE, WIDE } from "./table-parts";
import type { StoryLinks } from "./use-story-links";

export const rowButtonId = (id: string) => `evidence-${id}`;

function SortHeader({
  column,
  label,
  sort,
  onSort,
  className
}: {
  column: SortKey;
  label: string;
  sort: Sort;
  onSort: (key: SortKey) => void;
  className?: string;
}) {
  const active = sort.key === column;
  const SortIcon = !active
    ? ChevronsUpDownIcon
    : sort.direction === "ascending"
      ? ChevronUpIcon
      : ChevronDownIcon;
  return (
    <TableHead
      scope="col"
      aria-sort={active ? sort.direction : undefined}
      className={cn(
        "sticky top-0 z-10 h-[var(--spacing-40)] p-0 text-start",
        LINE,
        SURFACE,
        className
      )}
    >
      <button
        type="button"
        onClick={() => onSort(column)}
        className={cn(
          "flex h-full w-full items-center gap-[var(--spacing-4)] whitespace-nowrap px-[var(--spacing-8)] text-label-md pane-desktop:px-[var(--spacing-12)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]",
          active && "text-[var(--color-text-primary)]",
          FOCUS
        )}
      >
        {label}
        <SortIcon aria-hidden className="size-[var(--spacing-14)] shrink-0" />
      </button>
    </TableHead>
  );
}

function GapSummary({ component }: { component: RegistryComponent }) {
  const gaps = attentionItems([component])[0]?.gaps ?? [];
  if (gaps.length === 0) return <Status value={statusOf(component, "conformance")} />;
  const failing = gaps.filter(({ status }) => status === "fail").length;
  return (
    <Status
      value={failing ? "fail" : "pending"}
      label={failing ? `${failing} failing` : `${gaps.length} pending`}
    />
  );
}

export const EvidenceTable = forwardRef<
  HTMLDivElement,
  {
    components: RegistryComponent[];
    showLifecycle: boolean;
    sort: Sort;
    onSort: (key: SortKey) => void;
    expanded: ReadonlySet<string>;
    onToggle: (id: string) => void;
    onClearFilters: () => void;
    storyLinks: StoryLinks;
  }
>(function EvidenceTable(
  { components, showLifecycle, sort, onSort, expanded, onToggle, onClearFilters, storyLinks },
  ref
) {
  if (components.length === 0)
    return (
      <EmptyState
        title="No components match"
        description="Check the spelling, or clear the filters to see every component."
        action={
          <Button variant="neutral" onClick={onClearFilters}>
            Clear filters
          </Button>
        }
      />
    );

  const columnCount = EVIDENCE_COLUMNS.length + (showLifecycle ? 3 : 2);
  const headers = { sort, onSort };

  return (
    // The page scrolls, not the table. In a narrow pane the table still scrolls
    // sideways, which stops the header from sticking. In a wide pane it fits, and
    // "clip" rounds the corners without becoming a scroll area. Lumen's Table
    // always adds a scrolling wrapper, so only its parts are used.
    <div
      ref={ref}
      role="region"
      aria-label="Component evidence table"
      tabIndex={-1}
      className={cn(
        "overflow-x-auto pane-desktop:overflow-clip rounded-[var(--radius-lg)] border border-[var(--color-border-default)]",
        SURFACE,
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)]"
      )}
    >
      <table className="w-full border-separate border-spacing-0 text-body-sm">
        <caption className="sr-only">
          Evidence recorded for each component. Column headers sort the table; a component name
          shows its details.
        </caption>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <SortHeader {...headers} column="name" label="Component" className="start-0 z-20" />
            {showLifecycle && (
              <SortHeader {...headers} column="lifecycle" label="Lifecycle" className={WIDE} />
            )}
            {EVIDENCE_COLUMNS.map(({ key, label }) => (
              <SortHeader key={key} {...headers} column={key} label={label} className={WIDE} />
            ))}
            <SortHeader {...headers} column="gaps" label="Evidence" className={NARROW} />
          </TableRow>
        </TableHeader>
        <TableBody>
          {components.map((component) => {
            const open = expanded.has(component.id);
            const buttonId = rowButtonId(component.id);
            return (
              <Fragment key={component.id}>
                <TableRow className="group hover:bg-transparent">
                  <RowHeader id={buttonId} open={open} onToggle={() => onToggle(component.id)}>
                    <span className="min-w-0">
                      <span className="block text-body-sm-w500 text-[var(--color-text-primary)]">
                        {component.name}
                      </span>
                      <span className="block font-mono text-body-xs text-[var(--color-text-muted)]">
                        {component.id}
                      </span>
                    </span>
                  </RowHeader>
                  {showLifecycle && (
                    <Cell className={WIDE}>
                      <span className="text-[var(--color-text-muted)]">
                        {humanize(component.lifecycle ?? "missing")}
                      </span>
                    </Cell>
                  )}
                  {EVIDENCE_COLUMNS.map(({ key }) => (
                    <Cell key={key} className={WIDE}>
                      <Status value={statusOf(component, key)} />
                    </Cell>
                  ))}
                  <Cell className={NARROW}>
                    <GapSummary component={component} />
                  </Cell>
                </TableRow>
                {open && (
                  <DetailRow id={buttonId} columns={columnCount}>
                    <EvidenceDetail component={component} storyLinks={storyLinks} />
                  </DetailRow>
                )}
              </Fragment>
            );
          })}
        </TableBody>
      </table>
    </div>
  );
});
