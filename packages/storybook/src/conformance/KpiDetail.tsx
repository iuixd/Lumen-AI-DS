import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode
} from "react";
import {
  ChevronRightIcon,
  cn,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  TableCell,
  TableRow
} from "@lumen/ui";
import { ACCENT, PageLink, SPACE_MONO } from "../foundations/FoundationPage";
import {
  breakdownOf,
  commitUrl,
  documentName,
  evidenceUrl,
  fileUrl,
  goalView,
  measureOf,
  totalSaving,
  type CurrentReading,
  type HistoryEntry,
  type KpiRecord,
  type KpiRow,
  type ProductExample,
  type Saving
} from "../kpi-dashboard";
import { CopyCommand } from "./CopyCommand";
import { GoalBar, NEEDED, SKIPPABLE } from "./GoalBar";
import { BreakdownTable, History, HISTORY_LIMIT } from "./KpiHistory";
import { Change, ExternalLink, MUTED, Target, Value, Warning, type Formats } from "./kpi-parts";
import { Status } from "./status";
import { FOCUS, LINE, SURFACE } from "./table-parts";

/** `.lumen-expand` in @lumen/tokens reads the height from this variable, which Radix sets. */
const HEIGHT = "--radix-accordion-content-height";
const BAR = "h-[var(--spacing-12)]";

interface DetailProps {
  row: KpiRow;
  record: KpiRecord;
  /** Only for the KPI that is measured for this page. */
  reading: CurrentReading | null;
  problem: string | null;
  format: Formats;
}

/** Opens with the spring of Lumen's Accordion, and stays on the page until it has closed. */
export function KpiDetailRow({
  id,
  columns,
  open,
  ...detail
}: DetailProps & { id: string; columns: number; open: boolean }) {
  const [shown, setShown] = useState(open);
  // Details that are open when the page appears do not move.
  const [still, setStill] = useState(open);
  const box = useRef<HTMLDivElement>(null);
  if (open && !shown) setShown(true);
  if (!open && still) setStill(false);

  useLayoutEffect(() => {
    box.current?.style.setProperty(HEIGHT, `${box.current.scrollHeight}px`);
  }, [open, shown]);
  useEffect(() => {
    if (open) return;
    let current = true;
    const closing = box.current?.getAnimations?.() ?? [];
    void Promise.allSettled(closing.map(({ finished }) => finished)).then(() => {
      if (current) setShown(false);
    });
    return () => {
      current = false;
    };
  }, [open]);

  if (!shown) return null;
  return (
    <TableRow id={`${id}-detail`} className="hover:bg-transparent">
      <TableCell colSpan={columns} className={cn("whitespace-normal p-0", LINE, SURFACE)}>
        <div
          ref={box}
          data-state={open ? "open" : "closed"}
          className={cn("overflow-hidden", !still && "lumen-expand")}
        >
          <KpiDetail {...detail} />
        </div>
      </TableCell>
    </TableRow>
  );
}

/** One row of the two-column grid: the explanation, and beside it the evidence. */
function Part({
  intro,
  tinted,
  children
}: {
  intro: ReactNode;
  tinted?: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "grid gap-x-[var(--spacing-32)] gap-y-[var(--spacing-20)] px-[var(--spacing-16)] py-[var(--spacing-24)] pane-tablet:px-[var(--spacing-36)] pane-tablet:py-[var(--spacing-36)] pane-desktop:grid-cols-[var(--spacing-240)_minmax(0,1fr)]",
        LINE,
        tinted && "bg-[var(--color-background-app)]"
      )}
    >
      <div className="flex min-w-0 flex-col items-start gap-[var(--spacing-8)]">{intro}</div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function Heading({ children }: { children: ReactNode }) {
  return <h3 className="text-body-lg-w600 text-[var(--color-text-primary)]">{children}</h3>;
}

function KpiDetail({ row, record, reading, problem, format }: DetailProps) {
  const savings = reading?.savings ?? [];
  return (
    <div className="flex flex-col text-body-sm text-[var(--color-text-primary)]">
      <link rel="stylesheet" href={SPACE_MONO} />
      <GoalPart row={row} record={record} savings={savings} problem={problem} format={format} />
      <DocumentsPart row={row} record={record} savings={savings} format={format} />
      {savings.length > 0 && reading && (
        <SavingsPart savings={savings} commit={reading.commit} format={format} />
      )}
      <HistoryPart row={row} format={format} />
      {reading?.products[0] && <ProductPart product={reading.products[0]} format={format} />}
      <MeasuringPart row={row} record={record} reading={reading} format={format} />
    </div>
  );
}

/** The big number and the words that belong to it. */
function headline(row: KpiRow, view: ReturnType<typeof goalView>, format: Formats) {
  const { latest, definition, isShare } = row;
  const measure = measureOf(latest);
  if (measure === null) return { big: "No data", text: latest.reason ?? "No reason was recorded." };
  const value = isShare ? format.percent(measure) : format.number(measure);
  const counted =
    latest.of === undefined
      ? latest.scope && `in ${latest.scope}`
      : `${format.number(latest.value ?? 0)} of ${format.number(latest.of)}`;
  const unit = definition.breakdown?.unit.toLowerCase();
  if (definition.target === null)
    return { big: value, text: [counted ?? unit, "No goal set"].filter(Boolean).join(". ") };
  if (!view.distance) return { big: value, text: "Cannot be compared with the goal" };
  const { amount, side } = view.distance;
  if (side === "at") return { big: value, text: "Exactly at the goal" };
  const words = [isShare ? "percentage points" : unit, side, "the goal"].filter(Boolean).join(" ");
  return { big: format.amount(amount), text: words };
}

function GoalPart({
  row,
  record,
  savings,
  problem,
  format
}: Omit<DetailProps, "reading"> & { savings: Saving[] }) {
  const view = goalView(row, savings);
  const { big, text } = headline(row, view, format);
  const { measured, previous, isCurrent, isShare, target } = row;
  return (
    <Part
      intro={
        <>
          <h3 className="flex flex-col gap-[var(--spacing-4)]">
            <span className="text-display-md tabular-nums">{big}</span>{" "}
            <span className="text-body-md font-semibold">{text}</span>
          </h3>
          {target === "met" && <Status value="pass" label="Goal met" />}
          {target === "not-met" && <Warning>Goal not met</Warning>}
          {problem && (
            <p className="flex flex-col items-start gap-[var(--spacing-4)]">
              <Warning>Current value unavailable</Warning>
              <span className="[overflow-wrap:anywhere]">
                {problem} This is the last weekly record.
              </span>
            </p>
          )}
          <p className={cn("flex flex-col items-start", MUTED)}>
            <span>
              {isCurrent ? "Checked" : `Week ${record.week}, recorded`}{" "}
              <time dateTime={measured.at}>{format.date(measured.at)}</time>
            </span>
            <ExternalLink href={commitUrl(measured.commit)}>
              Commit {measured.commit.slice(0, 7)}
            </ExternalLink>
          </p>
        </>
      }
    >
      {view.points.length > 0 && (
        <GoalBar
          view={view}
          value={isShare ? format.percent : format.number}
          labels={{
            possible: "Possible",
            now: isCurrent ? "Now" : "Latest",
            goal: "Goal",
            last: previous ? format.day(previous.record.collectedAt) : ""
          }}
        />
      )}
      {!previous && <p className={cn("mt-[var(--spacing-8)]", MUTED)}>No earlier record yet.</p>}
    </Part>
  );
}

function DocumentsPart({
  row,
  record,
  savings,
  format
}: {
  row: KpiRow;
  record: KpiRecord;
  savings: Saving[];
  format: Formats;
}) {
  const { breakdown, name } = row.definition;
  if (!breakdown || row.latest.status === "missing") return null;
  const found = breakdownOf(row);
  const title = `Where the ${breakdown.unit.toLowerCase()} go`;
  if (!found)
    return (
      <Part intro={<Heading>{title}</Heading>}>
        <p className={MUTED}>
          No breakdown recorded in {record.week}. The next record will have one.
        </p>
      </Part>
    );
  const { parts } = found;
  const largest = parts[0].value || 1;
  const skip = (file: string) => totalSaving(savings.filter((saving) => saving.file === file));
  const hasSavings = savings.length > 0;
  const number = "py-[var(--spacing-8)] ps-[var(--spacing-12)] text-end align-top";
  const head = cn(number, LINE, "whitespace-nowrap font-normal");
  return (
    <Part
      intro={
        <>
          <Heading>{title}</Heading>
          {parts.length > 2 && (
            <p className={MUTED}>
              The two largest documents make up {format.percent(parts[0].share + parts[1].share)} of
              the reading.
            </p>
          )}
          {hasSavings && (
            <ul className="mt-[var(--spacing-8)] flex flex-col gap-[var(--spacing-4)]">
              {[
                [NEEDED, "Needed for the work"],
                [SKIPPABLE, "Could be skipped"]
              ].map(([fill, label]) => (
                <li key={label} className="flex items-center gap-[var(--spacing-8)]">
                  <span
                    aria-hidden
                    className={cn(BAR, "w-[var(--spacing-20)] rounded-[var(--radius-xs)]", fill)}
                  />
                  {label}
                </li>
              ))}
            </ul>
          )}
        </>
      }
    >
      <table className="w-full border-separate border-spacing-0 tabular-nums">
        <caption className="sr-only">
          {name}: {breakdown.unit.toLowerCase()} by {breakdown.part.toLowerCase()}, largest first
        </caption>
        <thead className={MUTED}>
          <tr>
            <th scope="col" className={cn("text-start font-normal", LINE)}>
              {breakdown.part}
            </th>
            <th scope="col" className={head}>
              {breakdown.unit}
            </th>
            {hasSavings && (
              <th scope="col" className={head}>
                Could skip
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {parts.map(({ file, value }) => {
            const skippable = skip(file);
            return (
              <tr key={file}>
                <th
                  scope="row"
                  className={cn("w-full py-[var(--spacing-8)] text-start font-normal", LINE)}
                >
                  <span className="grid items-center gap-x-[var(--spacing-16)] gap-y-[var(--spacing-4)] pane-tablet:grid-cols-[var(--spacing-224)_minmax(0,1fr)]">
                    <span>{documentName(file)}</span>
                    {/* Decorative: the numbers are in the next columns. */}
                    <span aria-hidden className="flex gap-[var(--spacing-2)]">
                      <span
                        className={cn(BAR, "rounded-[var(--radius-xs)]", NEEDED)}
                        style={{ width: `${((value - skippable) / largest) * 100}%` }}
                      />
                      {skippable > 0 && (
                        <span
                          className={cn(BAR, "rounded-[var(--radius-xs)]", SKIPPABLE)}
                          style={{ width: `${(skippable / largest) * 100}%` }}
                        />
                      )}
                    </span>
                  </span>
                </th>
                <td className={cn(number, LINE)}>{format.number(value)}</td>
                {hasSavings && (
                  <td className={cn(number, LINE)}>
                    {skippable > 0 ? (
                      <span className={cn("font-semibold", ACCENT)}>
                        {format.number(skippable)}
                      </span>
                    ) : (
                      <>
                        <span aria-hidden className={MUTED}>
                          –
                        </span>
                        <span className="sr-only">Nothing</span>
                      </>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </Part>
  );
}

function SavingsPart({
  savings,
  commit,
  format
}: {
  savings: Saving[];
  commit: string;
  format: Formats;
}) {
  return (
    <Part
      intro={
        <>
          <Heading>How to read less</Heading>
          <p className={MUTED}>
            {savings.length === 1
              ? "One change"
              : `${format.number(savings.length)} changes together`}{" "}
            could remove about {format.number(totalSaving(savings))} tokens that component work does
            not need.
          </p>
        </>
      }
    >
      <ul>
        {savings.map(({ id, value, action, reason, command, file, sections = [] }) => (
          <li
            key={id}
            className={cn(
              "grid items-center gap-x-[var(--spacing-24)] gap-y-[var(--spacing-8)] py-[var(--spacing-16)] first:pt-0 last:border-b-0 last:pb-0 pane-tablet:grid-cols-[var(--spacing-80)_minmax(0,1fr)_auto]",
              LINE
            )}
          >
            <p className={cn("text-headline-sm tabular-nums", ACCENT)}>
              {format.number(value)}
              <span className="sr-only"> tokens less:</span>
            </p>
            <div className="min-w-0">
              <h4 className="text-body-sm font-semibold">{action}</h4>
              <p className={MUTED}>{reason}</p>
            </div>
            {command ? (
              <CopyCommand command={command} />
            ) : (
              <ExternalLink href={fileUrl(commit, file, sections[0])}>
                {sections.length === 1 ? "See the section" : "See the sections"}
                <span className="sr-only"> in {documentName(file)}</span>
              </ExternalLink>
            )}
          </li>
        ))}
      </ul>
    </Part>
  );
}

function HistoryPart({ row, format }: { row: KpiRow; format: Formats }) {
  if (row.history.length < 2) return null;
  return (
    <Part
      intro={
        <>
          <Heading>Change over time</Heading>
          <p className={MUTED}>
            {row.history.length > HISTORY_LIMIT
              ? `The last ${format.number(HISTORY_LIMIT)} weekly records.`
              : "All weekly records."}
          </p>
        </>
      }
    >
      <History row={row} format={format} />
    </Part>
  );
}

function ProductPart({ product, format }: { product: ProductExample; format: Formats }) {
  const bars: [string, number][] = [
    ["Reading the files", product.files],
    ["Lookup command", product.lookup]
  ];
  const most = Math.max(product.files, product.lookup, 1);
  return (
    <Part
      tinted
      intro={
        <>
          <Heading>Building a product with Lumen?</Heading>
          <p className={MUTED}>
            The figures above are for changing Lumen itself. In a product, look up one component at
            a time.
          </p>
        </>
      }
    >
      <div className="flex flex-col gap-[var(--spacing-20)]">
        <dl className="flex flex-col gap-[var(--spacing-12)] tabular-nums">
          {bars.map(([label, value]) => (
            <div
              key={label}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-[var(--spacing-16)] gap-y-[var(--spacing-4)] pane-tablet:grid-cols-[var(--spacing-140)_minmax(0,1fr)_var(--spacing-64)]"
            >
              <dt>{label}</dt>
              <dd className="text-end font-semibold pane-tablet:order-last">
                {format.number(value)}
                <span className="sr-only"> tokens</span>
              </dd>
              <dd aria-hidden className="col-span-2 pane-tablet:col-span-1">
                <span
                  className={cn("block rounded-[var(--radius-xs)]", BAR, NEEDED)}
                  style={{ width: `${(value / most) * 100}%` }}
                />
              </dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap items-center justify-between gap-x-[var(--spacing-24)] gap-y-[var(--spacing-12)]">
          <CopyCommand command="node node_modules/@lumen/ui/bin/lookup.mjs DataTable" />
          <PageLink id="use-fewer-ai-tokens--docs">More ways to save tokens</PageLink>
        </div>
        <p className={MUTED}>
          Example: the parts of {product.screen} ({product.names.join(", ")}). Estimated tokens.
        </p>
      </div>
    </Part>
  );
}

/** Closed at first. It keeps everything that the details said before the parts above existed. */
function MeasuringPart({
  row,
  record,
  reading,
  format
}: Pick<DetailProps, "row" | "record" | "reading" | "format">) {
  const { definition, latest, baseline, previous, measured, isCurrent } = row;
  const earlier = (entry: HistoryEntry | null) =>
    entry ? (
      <>
        <Value result={entry.result} format={format} />
        <span className={MUTED}>
          {" "}
          in {entry.record.week}
          {!isCurrent && entry.record === record && ", the only comparable record"}
        </span>
      </>
    ) : (
      "None yet"
    );
  const facts: [string, ReactNode][] = [
    ["What it means", definition.meaning],
    ["How it is calculated", definition.calculation],
    ["Limits", definition.limits],
    [
      "Evidence",
      <Fragment key="evidence">
        <span className="block">{definition.source}</span>
        {latest.status !== "missing" && (
          <ExternalLink href={evidenceUrl(definition.evidence, measured, latest)}>
            {"file" in definition.evidence
              ? `Source at commit ${measured.commit.slice(0, 7)}`
              : "The runs behind this value"}
          </ExternalLink>
        )}
      </Fragment>
    ],
    [
      "How it was found",
      latest.status === "missing" ? (
        `Not found. ${latest.reason ?? "No reason was recorded."}`
      ) : (
        <>
          {latest.status === "estimated" ? "Estimated" : "Collected automatically"} on{" "}
          {format.date(measured.at)}
          {latest.period &&
            `, for ${format.date(latest.period.from)} to ${format.date(latest.period.to)}`}
          .{isCurrent && " Measured when this Storybook was built; it is not a weekly record."}
          {row.outdatedDefinition && " The calculation has changed since then."}
        </>
      )
    ],
    ["First comparable value", earlier(baseline)],
    ["Previous value", earlier(previous)],
    ["Change", <Change key="change" row={row} format={format} />],
    ["Target", <Target key="target" row={row} format={format} />],
    ["Owner", definition.owner ?? <span className={MUTED}>Not set</span>],
    ...(reading?.savings.length
      ? ([
          [
            "What could be skipped",
            "The size of released changelog entries, and of sections that component work does not need. The list is in kpi/reading-savings.json."
          ]
        ] satisfies [string, ReactNode][])
      : [])
  ];
  return (
    <Collapsible className="group/measuring">
      <div className="flex flex-wrap items-center justify-between gap-x-[var(--spacing-24)] pane-tablet:px-[var(--spacing-24)]">
        <h3>
          <CollapsibleTrigger
            className={cn(
              "flex min-h-[var(--spacing-48)] items-center gap-[var(--spacing-8)] rounded-[var(--radius-sm)] px-[var(--spacing-12)] text-start text-body-sm font-semibold",
              FOCUS
            )}
          >
            <ChevronRightIcon
              aria-hidden
              className="size-[var(--size-icon-sm)] shrink-0 text-[var(--color-icon-secondary)] transition-transform duration-[var(--duration-slow)] ease-[var(--easing-spring)] group-data-[state=open]/measuring:rotate-90 motion-reduce:transition-none rtl:group-data-[state=closed]/measuring:rotate-180"
            />
            How this is measured
          </CollapsibleTrigger>
        </h3>
        {reading && (
          <p className={cn("px-[var(--spacing-12)] py-[var(--spacing-8)]", MUTED)}>
            For your real usage, run{" "}
            <code className="font-mono text-code-sm text-[var(--color-text-primary)]">/usage</code>{" "}
            in Claude Code.
          </p>
        )}
      </div>
      <CollapsibleContent
        className="lumen-expand overflow-hidden"
        style={{ [HEIGHT]: "var(--radix-collapsible-content-height)" } as CSSProperties}
      >
        <div className="flex flex-col gap-[var(--spacing-24)] px-[var(--spacing-16)] pb-[var(--spacing-24)] pt-[var(--spacing-8)] pane-tablet:px-[var(--spacing-36)]">
          <dl className="grid gap-x-[var(--spacing-24)] gap-y-[var(--spacing-16)] pane-tablet:grid-cols-2 pane-desktop:grid-cols-3">
            {facts.map(([term, content]) => (
              <div key={term} className="min-w-0">
                <dt className="text-label-md">{term}</dt>
                <dd className="[overflow-wrap:anywhere]">{content}</dd>
              </div>
            ))}
          </dl>
          <BreakdownTable row={row} format={format} />
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
