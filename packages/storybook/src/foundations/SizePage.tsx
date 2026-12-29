import type { ReactNode } from "react";
import { size } from "@lumen/tokens";
import { Avatar, AvatarFallback, BellIcon } from "@lumen/ui";
import {
  CodeExamples,
  CopyButton,
  FoundationPage,
  MUTED,
  PageLink,
  RULE,
  SAMPLE,
  Section,
  TABLE_HEAD
} from "./FoundationPage";

type Token = Exclude<keyof typeof size, "_comment">;

interface Row {
  token: Token;
  use: string;
  /** The component that uses the token, and its page. */
  usedBy?: [name: string, page: string];
}

const APP_SHELL: Row["usedBy"] = ["AppShell", "layout-appshell--docs"];
const SIDE_NAV: Row["usedBy"] = ["SideNav", "layout-sidenav--docs"];

const LAYOUT: Row[] = [
  { token: "header-h", use: "Height of the top bar", usedBy: APP_SHELL },
  { token: "nav-expanded", use: "Width of the open navigation", usedBy: SIDE_NAV },
  { token: "nav-collapsed", use: "Width of the icon-only navigation", usedBy: SIDE_NAV },
  { token: "ai-panel-w", use: "Width of the AI side panel", usedBy: APP_SHELL },
  { token: "footer-h", use: "Height of the footer bar" }
];
const ICONS: Row[] = [
  { token: "icon-sm", use: "Beside small text and inside inputs" },
  { token: "icon-md", use: "Buttons, menus and navigation" },
  { token: "icon-lg", use: "Standalone icons and empty states" }
];
const AVATARS: Row[] = [
  { token: "avatar-sm", use: "Dense lists and comments" },
  { token: "avatar-md", use: "Lists and menus" },
  { token: "avatar-lg", use: "Profiles and headers" }
];
const TOUCH: Row[] = [
  { token: "touch-target", use: "Tap area around any control, even when the control looks smaller" }
];

const variable = (token: Token) => `var(--size-${token})`;

/** The Size page: each group of sizes as a picture, then as a table. */
export function SizePage() {
  return (
    <FoundationPage
      title="Size"
      lead="Fixed sizes for parts of the interface that should match on every screen."
    >
      <Section title="Layout" use="The fixed frame around every screen.">
        <div className="mt-[var(--spacing-20)] grid gap-[var(--spacing-24)] pane-desktop:grid-cols-2">
          <Screen nav="nav-expanded" caption="Navigation open" />
          <Screen nav="nav-collapsed" panel caption="Navigation collapsed, AI panel open" />
        </div>
        <SizeTable label="Layout sizes" rows={LAYOUT} />
      </Section>

      <Section title="Icons" use="Match the icon to the text beside it.">
        <Samples>
          {ICONS.map(({ token }) => (
            <Sample key={token} token={token}>
              <BellIcon style={{ width: variable(token), height: variable(token) }} />
            </Sample>
          ))}
        </Samples>
        <SizeTable label="Icon sizes" rows={ICONS} />
      </Section>

      <Section title="Avatars" use="People and teams.">
        <Samples>
          {AVATARS.map(({ token }) => (
            <Sample key={token} token={token}>
              <Avatar style={{ width: variable(token), height: variable(token) }}>
                <AvatarFallback className="bg-[var(--color-background-inverse)] text-label-sm text-[var(--color-text-inverse)]">
                  SK
                </AvatarFallback>
              </Avatar>
            </Sample>
          ))}
        </Samples>
        <SizeTable label="Avatar sizes" rows={AVATARS} />
      </Section>

      <Section title="Touch" use="The smallest comfortable area to tap.">
        <Samples>
          <Sample token="touch-target">
            <span
              className="flex items-center justify-center rounded-md border border-dashed border-[var(--color-brand-default)]"
              style={{ width: variable("touch-target"), height: variable("touch-target") }}
            >
              <BellIcon style={{ width: variable("icon-md"), height: variable("icon-md") }} />
            </span>
          </Sample>
          <p className={`max-w-[60ch] self-center text-body-md ${MUTED}`}>
            The icon is {size["icon-md"].value} px. The dashed area around it is what responds to a
            tap.
          </p>
        </Samples>
        <SizeTable label="Touch sizes" rows={TOUCH} />
      </Section>

      <Section title="How to use a size">
        <CodeExamples
          examples={[
            {
              title: "Tailwind class",
              code: ['<div className="', "h-[var(--size-header-h)]", '">']
            },
            { title: "CSS", code: ["height: ", "var(--size-header-h)", ";"] }
          ]}
        />
      </Section>
    </FoundationPage>
  );
}

/** The screen that the pictures show. The parts have their real share of it. */
const SCREEN = { width: 1120, height: 680 };
const across = (token: Token) => `${(size[token].value / SCREEN.width) * 100}%`;
const down = (token: Token) => `${(size[token].value / SCREEN.height) * 100}%`;

const PART =
  "border-[var(--color-primary-200)] bg-[var(--color-primary-50)] [[data-theme=dark]_&]:border-[var(--color-primary-700)] [[data-theme=dark]_&]:bg-[var(--color-primary-900)]";
const PART_NAME =
  "font-mono text-body-xs font-bold text-[var(--color-primary-600)] [[data-theme=dark]_&]:text-[var(--color-primary-200)]";
const NAV_LINE =
  "bg-[var(--color-primary-200)] [[data-theme=dark]_&]:bg-[var(--color-primary-600)]";

function Screen({
  nav,
  panel = false,
  caption
}: {
  nav: "nav-expanded" | "nav-collapsed";
  panel?: boolean;
  caption: string;
}) {
  const open = nav === "nav-expanded";
  const bar = `flex shrink-0 items-center justify-center ${PART} ${PART_NAME}`;
  return (
    <figure>
      <div
        aria-hidden
        className="flex flex-col overflow-hidden rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-background-default)]"
        style={{ aspectRatio: `${SCREEN.width} / ${SCREEN.height}` }}
      >
        <div className={`${bar} border-b`} style={{ height: down("header-h") }}>
          header-h
        </div>
        <div className="flex min-h-0 flex-1">
          <div
            className={`flex shrink-0 flex-col justify-between border-r ${PART}`}
            style={{ width: across(nav) }}
          >
            <div
              className={`flex flex-col gap-[var(--spacing-10)] py-[var(--spacing-16)] ${open ? "px-[14%]" : "px-[25%]"}`}
            >
              {[1, 2, 3, 4, 5].map((line) => (
                <span key={line} className={`h-[var(--spacing-6)] rounded-pill ${NAV_LINE}`} />
              ))}
            </div>
            {open && (
              <span
                className={`hidden pb-[var(--spacing-12)] text-center pane-tablet:block ${PART_NAME}`}
              >
                {nav}
              </span>
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-between p-[var(--spacing-16)]">
            <div className="flex flex-col gap-[var(--spacing-10)]">
              {["45%", "85%", "75%", "55%"].map((width, index) => (
                <span
                  key={width}
                  className={`rounded-pill bg-[var(--color-border-default)] ${index ? "h-[var(--spacing-6)]" : "h-[var(--spacing-12)]"}`}
                  style={{ width }}
                />
              ))}
            </div>
            <span className={`${PART_NAME} ${open ? "pane-tablet:hidden" : ""}`}>← {nav}</span>
          </div>
          {panel && (
            <div className={`${bar} border-l`} style={{ width: across("ai-panel-w") }}>
              ai-panel-w
            </div>
          )}
        </div>
        <div className={`${bar} border-t`} style={{ height: down("footer-h") }}>
          footer-h
        </div>
      </div>
      <figcaption className={`mt-[var(--spacing-12)] text-body-sm ${MUTED}`}>{caption}</figcaption>
    </figure>
  );
}

function Samples({ children }: { children: ReactNode }) {
  return (
    <div
      className={`${SAMPLE} mt-[var(--spacing-20)] flex flex-wrap gap-x-[var(--spacing-56)] gap-y-[var(--spacing-24)]`}
    >
      {children}
    </div>
  );
}

function Sample({ token, children }: { token: Token; children: ReactNode }) {
  return (
    <div aria-hidden>
      <div className="flex h-[var(--spacing-48)] items-center">{children}</div>
      <p className={`mt-[var(--spacing-8)] font-mono text-body-xs ${MUTED}`}>{token}</p>
    </div>
  );
}

function SizeTable({ label, rows }: { label: string; rows: Row[] }) {
  const wide = "hidden pane-tablet:table-cell";
  const cell = "py-[var(--spacing-12)] pr-[var(--spacing-16)] text-left";
  return (
    <table
      aria-label={label}
      className="mt-[var(--spacing-24)] w-full table-fixed border-collapse text-body-md"
    >
      <thead>
        <tr className={`border-b ${RULE}`}>
          <th scope="col" className={`${TABLE_HEAD} pane-tablet:w-[24%]`}>
            Token
          </th>
          <th scope="col" className={`${TABLE_HEAD} ${wide} w-[10%]`}>
            Size
          </th>
          <th scope="col" className={`${TABLE_HEAD} ${wide}`}>
            Use for
          </th>
          <th scope="col" className={`${TABLE_HEAD} ${wide} w-[15%]`}>
            Used by
          </th>
          <th scope="col" className={`${TABLE_HEAD} w-[var(--spacing-64)]`}>
            <span className="sr-only">Copy</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ token, use, usedBy }) => {
          const user = usedBy ? (
            <PageLink id={usedBy[1]}>{usedBy[0]}</PageLink>
          ) : (
            <span className={MUTED}>Not used yet</span>
          );
          return (
            <tr key={token} className={`border-b ${RULE}`}>
              <th scope="row" className={`${cell} font-normal`}>
                <span className="block font-semibold">size.{token}</span>
                <code className={`block font-mono text-body-xs ${MUTED}`}>--size-{token}</code>
                <span className="mt-[var(--spacing-4)] block text-body-sm pane-tablet:hidden">
                  <span className={`block ${MUTED}`}>
                    {size[token].value} px · {use}
                  </span>
                  {user}
                </span>
              </th>
              <td className={`${cell} ${wide} whitespace-nowrap`}>{size[token].value} px</td>
              <td className={`${cell} ${wide} ${MUTED}`}>{use}</td>
              <td className={`${cell} ${wide}`}>{user}</td>
              <td className="py-[var(--spacing-12)] text-right align-top pane-tablet:align-middle">
                <CopyButton text={`--size-${token}`} />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
