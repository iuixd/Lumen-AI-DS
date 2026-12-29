import { Fragment, type ReactNode } from "react";
import { breakpoint, typography } from "@lumen/tokens";
import { Button } from "@lumen/ui";
import {
  CODE,
  CopyButton,
  FoundationPage,
  GroupHeading,
  MUTED,
  RULE,
  SAMPLE,
  TABLE_HEAD
} from "./FoundationPage";

const GROUPS: {
  name: string;
  use: string;
  styles: { style: keyof typeof typography.scale; sample: ReactNode }[];
}[] = [
  {
    name: "Display",
    use: "Opening statements. One per page.",
    styles: [
      {
        style: "display-lg",
        sample: <span className="text-display-lg tracking-tight">Design at full scale</span>
      },
      {
        style: "display-md",
        sample: <span className="text-display-md tracking-tight">Built for every team</span>
      },
      {
        style: "display-sm",
        sample: <span className="text-display-sm tracking-tight">One system, many products</span>
      }
    ]
  },
  {
    name: "Headline",
    use: "Page and section titles.",
    styles: [
      {
        style: "headline-lg",
        sample: <span className="text-headline-lg">Workspace settings</span>
      },
      {
        style: "headline-md",
        sample: <span className="text-headline-md">Members and permissions</span>
      },
      {
        style: "headline-sm",
        sample: <span className="text-headline-sm">Pending invitations</span>
      }
    ]
  },
  {
    name: "Title",
    use: "Names of cards, panels and dialogs.",
    styles: [
      { style: "title-lg", sample: <span className="text-title-lg">Invite a teammate</span> }
    ]
  },
  {
    name: "Body",
    use: "Reading text. Medium is the default.",
    styles: [
      {
        style: "body-lg",
        sample: (
          <span className="text-body-lg">
            Lumen gives product teams a shared set of parts, so each new screen starts from
            decisions already made.
          </span>
        )
      },
      {
        style: "body-md",
        sample: (
          <span className="text-body-md">
            Changes apply to everyone in this workspace. People you remove lose access straight
            away, and their files stay with the team.
          </span>
        )
      }
    ]
  },
  {
    name: "Button",
    use: "Button labels only.",
    styles: [
      { style: "standard-button-xl", sample: <Button size="xl">Create workspace</Button> },
      { style: "standard-button-sm", sample: <Button size="sm">Add member</Button> }
    ]
  }
];

const WEIGHTS: Record<number, string> = { 400: "Regular", 500: "Medium", 600: "Semibold" };

/** The screens on which the token has its own size. */
function responsive(style: keyof typeof typography.scale) {
  const screens = ["tablet", "mobile"].filter((screen) => screen in typography.scale[style]);
  const text = screens.join(", ");
  return text ? text[0].toUpperCase() + text.slice(1) : "Fixed";
}

/** The Typography page: every class by role, then the classes on one screen. */
export function TypographyPage() {
  return (
    <FoundationPage
      title="Typography"
      lead={
        <>
          One class sets size, line height and weight. Choose by role, then by size. Start with{" "}
          <code className={CODE}>text-body-md</code>.
        </>
      }
    >
      <StyleTable />
      <p className={`mt-[var(--spacing-24)] text-body-sm ${MUTED}`}>
        Sizes are in pixels, for desktop. Styles marked Tablet or Mobile are smaller there: tablet
        is {breakpoint.tablet.value} to {breakpoint.desktop.value - 1} px wide, and mobile is up to{" "}
        {breakpoint.tablet.value - 1} px.
      </p>
      <InUse />
    </FoundationPage>
  );
}

function StyleTable() {
  const wide = "hidden pane-tablet:table-cell";
  const cell = "py-[var(--spacing-20)] pr-[var(--spacing-16)] text-left align-baseline";
  return (
    <table aria-label="Type classes" className="mt-[var(--spacing-40)] w-full border-collapse">
      <thead>
        <tr className={`border-b ${RULE}`}>
          <th scope="col" className={`${TABLE_HEAD} pane-tablet:w-[23%]`}>
            Class
          </th>
          {["Sample", "Size", "Weight", "Responsive"].map((name) => (
            <th key={name} scope="col" className={`${TABLE_HEAD} ${wide}`}>
              {name}
            </th>
          ))}
          <th scope="col" className={TABLE_HEAD}>
            <span className="sr-only">Copy</span>
          </th>
        </tr>
      </thead>
      {GROUPS.map(({ name, use, styles }, group) => (
        <tbody key={name} className="text-body-md">
          <GroupHeading name={name} use={use} columns={6} first={group === 0} />
          {styles.map(({ style, sample }) => {
            const { fontSize, weight } = typography.scale[style];
            const screens = responsive(style);
            return (
              <tr key={style} className={`border-b last:border-b-0 ${RULE}`}>
                <th scope="row" className={`${cell} font-normal`}>
                  <code className="font-mono text-body-sm">{`text-${style}`}</code>
                  <span className="mt-[var(--spacing-12)] block pane-tablet:hidden">{sample}</span>
                  <span
                    className={`mt-[var(--spacing-8)] block text-body-sm pane-tablet:hidden ${MUTED}`}
                  >
                    {fontSize} · {WEIGHTS[weight]} · {screens}
                  </span>
                </th>
                <td className={`${cell} ${wide}`}>
                  <span className="block max-w-[34rem]">{sample}</span>
                </td>
                <td className={`${cell} ${wide} tabular-nums`}>{fontSize}</td>
                <td className={`${cell} ${wide}`}>{WEIGHTS[weight]}</td>
                <td className={`${cell} ${wide} whitespace-nowrap ${MUTED}`}>{screens}</td>
                <td className="py-[var(--spacing-12)] text-right align-top pane-tablet:align-middle">
                  <CopyButton text={`text-${style}`} />
                </td>
              </tr>
            );
          })}
        </tbody>
      ))}
    </table>
  );
}

function InUse() {
  const lines: { name: string; space: string; content: ReactNode }[] = [
    {
      name: "text-headline-lg",
      space: "",
      content: <p className="text-headline-lg tracking-tight">Bring your team into Lumen</p>
    },
    {
      name: "text-body-lg",
      space: "mt-[var(--spacing-16)]",
      content: (
        <p className="text-body-lg">
          Invite the people you design and build with. Everyone works from the same components.
        </p>
      )
    },
    {
      name: "text-body-md",
      space: "mt-[var(--spacing-16)]",
      content: (
        <p className={`text-body-md ${MUTED}`}>
          You can change roles or remove members at any time.
        </p>
      )
    },
    {
      name: "text-standard-button-xl",
      space: "mt-[var(--spacing-24)]",
      content: <Button size="xl">Invite members</Button>
    }
  ];
  return (
    <section aria-labelledby="in-use" className="mt-[var(--spacing-64)]">
      <h2 id="in-use" className="text-headline-md tracking-tight">
        In use
      </h2>
      <p className={`mt-[var(--spacing-8)] text-body-md ${MUTED}`}>
        Four classes are enough for most screens.
      </p>
      <div
        className={`${SAMPLE} mt-[var(--spacing-24)] grid items-baseline gap-x-[var(--spacing-64)] pane-tablet:grid-cols-[minmax(0,1fr)_auto] pane-desktop:p-[var(--spacing-48)]`}
      >
        {lines.map(({ name, space, content }) => (
          <Fragment key={name}>
            <div className={space}>{content}</div>
            <code className={`${CODE} mt-[var(--spacing-4)] text-body-sm pane-tablet:mt-0`}>
              {name}
            </code>
          </Fragment>
        ))}
      </div>
    </section>
  );
}
