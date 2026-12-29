import { useRef, type ReactNode, type RefObject } from "react";
import { motion } from "@lumen/tokens";
import { Badge, IconButton, PlayIcon } from "@lumen/ui";
import { ACCENT, FoundationPage, MUTED, RULE, SAMPLE, Section, TABLE_HEAD } from "./FoundationPage";

type Duration = "instant" | "fast" | "moderate" | "slow" | "slower";
type Easing = "standard" | "enter" | "exit" | "linear" | "emphasized" | "spring";

const DURATIONS: { name: Duration; use: string; note?: string }[] = [
  { name: "instant", use: "No movement, such as for people who prefer reduced motion" },
  { name: "fast", use: "Hover and focus" },
  { name: "moderate", use: "Popovers, tooltips and toasts" },
  { name: "slow", use: "Drawers, dialogs and panels" },
  { name: "slower", use: "The largest surfaces", note: "Not used yet" }
];

const EASINGS: { name: Easing; use: string; note?: string }[] = [
  { name: "standard", use: "Most changes" },
  { name: "enter", use: "Something that appears" },
  { name: "exit", use: "Something that leaves" },
  { name: "linear", use: "Constant speed, such as a rotation" },
  {
    name: "emphasized",
    use: "Large changes that need attention",
    note: "Not in Figma, may change"
  },
  { name: "spring", use: "A small bounce", note: "Not used yet" }
];

const MOMENTS: { moment: string; duration: Duration; easing: Easing }[] = [
  { moment: "Hover or focus a control", duration: "fast", easing: "standard" },
  { moment: "Open a popover or tooltip", duration: "moderate", easing: "enter" },
  { moment: "Open a dialog or drawer", duration: "slow", easing: "enter" },
  { moment: "Close a dialog or drawer", duration: "moderate", easing: "exit" }
];

const LONGEST = motion.duration.slower.value;
const TICKS = Array.from({ length: LONGEST / 100 + 1 }, (_, index) => index * 100);
/** Easing is hard to see at its real speed, so its examples play in one second. */
const EASING_DEMO = 1000;

/** Plays from the start each time. People who ask for reduced motion see no movement. */
function play(
  ref: RefObject<HTMLElement>,
  keyframes: Keyframe[],
  duration: number,
  easing = "linear"
) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  ref.current?.getAnimations().forEach((animation) => animation.cancel());
  ref.current?.animate(keyframes, { duration: reduced ? 0 : duration, easing });
}

function PlayButton({ name, onClick }: { name: string; onClick: () => void }) {
  return (
    <IconButton
      variant="neutral-outline"
      className="rounded-full"
      icon={<PlayIcon />}
      aria-label={`Play ${name}`}
      title={`Play ${name}`}
      onClick={onClick}
    />
  );
}

/** The Motion page: how long, how it moves, and which two go together. */
export function MotionPage() {
  return (
    <FoundationPage
      title="Motion"
      lead="How long a change takes, and how it moves. Pick the shortest duration that still feels clear."
    >
      <Section title="Duration">
        <table
          aria-label="Durations"
          className="mt-[var(--spacing-24)] w-full border-collapse text-body-md"
        >
          <thead>
            <tr className={`border-b ${RULE}`}>
              <th scope="col" className={TABLE_HEAD}>
                Name
              </th>
              <th scope="col" className={`${TABLE_HEAD} ${WIDE}`}>
                Time
              </th>
              <th scope="col" className={`${TABLE_HEAD} ${WIDE} w-[38%]`}>
                <span className="sr-only">Length in milliseconds</span>
                <span aria-hidden className="relative block h-[1lh]">
                  {TICKS.map((tick) => (
                    <span
                      key={tick}
                      className="absolute -translate-x-1/2"
                      style={{ left: `${(tick / LONGEST) * 100}%` }}
                    >
                      {tick}
                    </span>
                  ))}
                </span>
              </th>
              <th scope="col" className={`${TABLE_HEAD} ${WIDE} pl-[var(--spacing-24)]`}>
                Use for
              </th>
              <th scope="col" className={TABLE_HEAD}>
                <span className="sr-only">Play</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {DURATIONS.map((row) => (
              <DurationRow key={row.name} {...row} />
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="Easing">
        <p className={`mt-[var(--spacing-8)] text-body-md ${MUTED}`}>
          Dots mark equal moments in time. Wide gaps are fast; tight gaps are slow. Play takes one
          second, so that the difference is easy to see.
        </p>
        <ul className="mt-[var(--spacing-40)] grid gap-x-[var(--spacing-56)] gap-y-[var(--spacing-48)] pane-tablet:grid-cols-2 pane-desktop:grid-cols-3">
          {EASINGS.map((easing) => (
            <EasingCard key={easing.name} {...easing} />
          ))}
        </ul>
      </Section>

      <Section title="Put them together">
        <table
          aria-label="Duration and easing for common moments"
          className="mt-[var(--spacing-24)] w-full border-collapse text-body-md"
        >
          <thead>
            <tr className={`border-b ${RULE}`}>
              <th scope="col" className={TABLE_HEAD}>
                Moment
              </th>
              {["Duration", "Easing", "Example"].map((name) => (
                <th key={name} scope="col" className={`${TABLE_HEAD} ${WIDE}`}>
                  {name}
                </th>
              ))}
              <th scope="col" className={TABLE_HEAD}>
                <span className="sr-only">Play</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {MOMENTS.map((row) => (
              <MomentRow key={row.moment} {...row} />
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="How to use motion">
        <div className="mt-[var(--spacing-24)] grid gap-[var(--spacing-20)] pane-tablet:grid-cols-2">
          <div className={SAMPLE}>
            <h3 className="text-body-sm font-semibold">CSS</h3>
            <pre className="mt-[var(--spacing-12)] whitespace-pre-wrap font-mono text-body-sm">
              {"transition: opacity\n  "}
              <span className={ACCENT}>{"var(--duration-moderate)\n  var(--easing-enter)"}</span>;
            </pre>
          </div>
          <div className={SAMPLE}>
            <h3 className="text-body-sm font-semibold">Reduced motion</h3>
            <p className="mt-[var(--spacing-12)] text-body-md">
              When someone asks for less motion, switch to instant. The change should still be clear
              without any movement.
            </p>
          </div>
        </div>
      </Section>
    </FoundationPage>
  );
}

const WIDE = "hidden pane-tablet:table-cell";
const CELL = "py-[var(--spacing-12)] pr-[var(--spacing-16)] text-left";
const NAME = "font-mono text-body-sm font-bold";

function Note({ children }: { children: ReactNode }) {
  return <Badge status="warning">{children}</Badge>;
}

function DurationRow({ name, use, note }: (typeof DURATIONS)[number]) {
  const bar = useRef<HTMLSpanElement>(null);
  const phoneBar = useRef<HTMLSpanElement>(null);
  const time = motion.duration[name].value;
  const chart = (ref: RefObject<HTMLSpanElement>) => (
    <span aria-hidden className="relative block h-[var(--spacing-40)]">
      {TICKS.map((tick) => (
        <span
          key={tick}
          className={`absolute inset-y-0 border-l ${RULE}`}
          style={{ left: `${(tick / LONGEST) * 100}%` }}
        />
      ))}
      <span
        ref={ref}
        className="absolute left-0 top-1/2 h-[var(--spacing-10)] min-w-[3px] origin-left -translate-y-1/2 rounded-r-pill bg-[var(--color-brand-default)]"
        style={{ width: `${(time / LONGEST) * 100}%` }}
      />
    </span>
  );
  const useFor = (
    <span className="flex flex-wrap items-center gap-x-[var(--spacing-12)] gap-y-[var(--spacing-4)]">
      <span className={MUTED}>{use}</span>
      {note && <Note>{note}</Note>}
    </span>
  );
  return (
    <tr className={`border-b last:border-b-0 ${RULE}`}>
      <th scope="row" className={`${CELL} font-normal`}>
        <span className={NAME}>{name}</span>
        <span className="block pane-tablet:hidden">
          <span className="block">{time} ms</span>
          {useFor}
          <span className="mt-[var(--spacing-8)] block">{chart(phoneBar)}</span>
        </span>
      </th>
      <td className={`${CELL} ${WIDE} whitespace-nowrap tabular-nums`}>{time} ms</td>
      <td className={`${CELL} ${WIDE}`}>{chart(bar)}</td>
      <td className={`${CELL} ${WIDE} pl-[var(--spacing-24)]`}>{useFor}</td>
      <td className="py-[var(--spacing-12)] text-right align-top pane-tablet:align-middle">
        <PlayButton
          name={name}
          onClick={() => [bar, phoneBar].forEach((ref) => play(ref, [{ width: 0 }, {}], time))}
        />
      </td>
    </tr>
  );
}

type Curve = [number, number, number, number];

function curveOf(name: Easing): Curve {
  const numbers = motion.easing[name].value.match(/-?[\d.]+/g)?.map(Number);
  return numbers?.length === 4 ? (numbers as Curve) : [0, 0, 1, 1];
}

/** How far a curve has moved at one moment, both from 0 to 1. */
function progressAt([x1, y1, x2, y2]: Curve, moment: number) {
  const bezier = (a: number, b: number, t: number) =>
    3 * a * t * (1 - t) ** 2 + 3 * b * t ** 2 * (1 - t) + t ** 3;
  let low = 0;
  let high = 1;
  for (let step = 0; step < 30; step += 1) {
    const middle = (low + high) / 2;
    if (bezier(x1, x2, middle) < moment) low = middle;
    else high = middle;
  }
  return bezier(y1, y2, low);
}

const DOTS = 9;
const DOT =
  "absolute top-0 size-[var(--spacing-12)] -translate-x-1/2 rounded-full bg-[var(--color-brand-default)]";
/** Leaves space at both ends: a dot is wide, and `spring` goes past the end. */
const place = (progress: number) => `${2 + progress * 84}%`;

function EasingCard({ name, use, note }: (typeof EASINGS)[number]) {
  const mover = useRef<HTMLSpanElement>(null);
  const curve = curveOf(name);
  const [x1, y1, x2, y2] = curve;
  return (
    <li>
      <svg
        role="img"
        aria-label={`${name} curve`}
        viewBox="-1 -8 202 100"
        className="block w-full overflow-visible"
        fill="none"
      >
        <path d="M0 0H200M0 90H200" className="stroke-[var(--color-border-default)]" />
        <path
          d={`M0 90C${x1 * 200} ${90 - y1 * 90} ${x2 * 200} ${90 - y2 * 90} 200 0`}
          className="stroke-[var(--color-text-primary)]"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      </svg>
      <span aria-hidden className="relative mt-[var(--spacing-20)] block h-[var(--spacing-12)]">
        {Array.from({ length: DOTS }, (_, index) => (
          <span
            key={index}
            className={DOT}
            style={{
              left: place(progressAt(curve, index / (DOTS - 1))),
              opacity: 0.2 + (index / (DOTS - 1)) * 0.6
            }}
          />
        ))}
        <span ref={mover} className={DOT} style={{ left: place(1) }} />
      </span>
      <div className="mt-[var(--spacing-20)] flex items-start justify-between gap-[var(--spacing-16)]">
        <div>
          <h3 className={NAME}>{name}</h3>
          <p className={`mt-[var(--spacing-4)] text-body-md ${MUTED}`}>{use}</p>
          {note && (
            <p className="mt-[var(--spacing-8)]">
              <Note>{note}</Note>
            </p>
          )}
        </div>
        <PlayButton
          name={name}
          onClick={() =>
            play(
              mover,
              [{ left: place(0) }, { left: place(1) }],
              EASING_DEMO,
              motion.easing[name].value
            )
          }
        />
      </div>
    </li>
  );
}

function MomentRow({ moment, duration, easing }: (typeof MOMENTS)[number]) {
  const mover = useRef<HTMLSpanElement>(null);
  const phoneMover = useRef<HTMLSpanElement>(null);
  const track = (ref: RefObject<HTMLSpanElement>) => (
    <span
      aria-hidden
      className="relative block h-[var(--spacing-12)] w-[var(--spacing-140)] rounded-pill bg-[var(--color-background-subtle)]"
    >
      <span ref={ref} className={DOT} style={{ left: "96%" }} />
    </span>
  );
  return (
    <tr className={`border-b ${RULE}`}>
      <th scope="row" className={`${CELL} font-normal`}>
        {moment}
        <span className="block pane-tablet:hidden">
          <span className={`${NAME} ${MUTED}`}>
            {duration}, {easing}
          </span>
          <span className="mt-[var(--spacing-8)] block">{track(phoneMover)}</span>
        </span>
      </th>
      <td className={`${CELL} ${WIDE} ${NAME}`}>{duration}</td>
      <td className={`${CELL} ${WIDE} ${NAME}`}>{easing}</td>
      <td className={`${CELL} ${WIDE}`}>{track(mover)}</td>
      <td className="py-[var(--spacing-12)] text-right align-top pane-tablet:align-middle">
        <PlayButton
          name={moment}
          onClick={() =>
            [mover, phoneMover].forEach((ref) =>
              play(
                ref,
                [{ left: "4%" }, { left: "96%" }],
                motion.duration[duration].value,
                motion.easing[easing].value
              )
            )
          }
        />
      </td>
    </tr>
  );
}
