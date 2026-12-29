import type { CSSProperties, ReactNode } from "react";
import { colorPrimitives, semanticColor } from "@lumen/tokens";
import { Button } from "@lumen/ui";
import {
  CodeExamples,
  CopyButton,
  FoundationPage,
  GroupHeading,
  MUTED,
  RULE,
  TABLE_HEAD
} from "./FoundationPage";

type Theme = "light" | "dark";
type Look = "fill" | "text" | "outline" | "dot";

const GROUPS: { name: string; use: string; look: Look; roles: [string, string][] }[] = [
  {
    name: "Background",
    use: "Surfaces, from the page up to raised cards.",
    look: "fill",
    roles: [
      ["background.default", "Main content surface"],
      ["background.app", "Page behind all content"],
      ["background.raised", "Cards, menus and dialogs"],
      ["background.hover", "A surface under the pointer"],
      ["background.disabled", "A surface that can’t be used"]
    ]
  },
  {
    name: "Text",
    use: "Everything people read.",
    look: "text",
    roles: [
      ["text.title", "Headings and key values"],
      ["text.body", "Paragraphs, labels and descriptions"],
      ["text.link", "Links inside or beside text"],
      ["text.danger", "Error messages"]
    ]
  },
  {
    name: "Border",
    use: "Edges and focus.",
    look: "outline",
    roles: [
      ["border.default", "Outlines and dividers"],
      ["border.focus", "Focus ring"]
    ]
  },
  {
    name: "Brand",
    use: "Lumen’s accent.",
    look: "fill",
    roles: [["brand.default", "Brand accents"]]
  },
  {
    name: "Status",
    use: "Outcomes and alerts. Always pair with an icon or words.",
    look: "dot",
    roles: [
      ["status.success", "Completed or healthy"],
      ["status.warning", "Needs attention soon"],
      ["status.error", "Failed or blocked"],
      ["status.info", "Helpful context"]
    ]
  }
];

/** Every role of one theme: "text.title" to the palette color it uses. */
function rolesOf(theme: Theme) {
  const roles: Record<string, string> = {};
  const walk = (value: unknown, path: string[]) => {
    if (typeof value === "string") roles[path.join(".")] = value;
    else if (value && typeof value === "object")
      for (const [key, child] of Object.entries(value))
        if (!key.startsWith("_")) walk(child, [...path, key]);
  };
  walk(semanticColor[theme], []);
  return roles;
}
const ROLES = { light: rolesOf("light"), dark: rolesOf("dark") };

const palette: Record<string, string> = colorPrimitives;
/** The color itself. A page has one theme, so the other one cannot come from a variable. */
const colorOf = (role: string, theme: Theme) => palette[ROLES[theme][role]] ?? ROLES[theme][role];
const paletteName = (role: string, theme: Theme) =>
  ROLES[theme][role].replace("neutral.white", "white").replace(".", "-");
const variableOf = (role: string) => `--color-${role.replace(/\./g, "-")}`;

/** Sets the light theme inside a dark page. Dark has the `data-theme` attribute for this. */
const LIGHT_THEME = Object.fromEntries(
  Object.keys(ROLES.light).map((role) => [variableOf(role), colorOf(role, "light")])
) as CSSProperties;

/** The Color Roles page: one card in both themes, then every role with both colors. */
export function ColorRolesPage() {
  return (
    <FoundationPage
      title="Color Roles"
      lead="Colors named for their job. Pick a role once and it works in both themes."
    >
      <figure className="mt-[var(--spacing-40)]">
        <div
          className={`grid overflow-hidden rounded-[var(--radius-lg)] border pane-tablet:grid-cols-2 ${RULE}`}
        >
          <Preview theme="light" />
          <Preview theme="dark" />
        </div>
        <figcaption className={`mt-[var(--spacing-12)] text-body-sm ${MUTED}`}>
          The same component and the same roles in each theme.
        </figcaption>
      </figure>

      <RoleTable />
      <HowToUse />
    </FoundationPage>
  );
}

/** A picture of a card, so nothing in it can be focused or pressed. */
function Preview({ theme }: { theme: Theme }) {
  return (
    <div
      ref={(element) => element?.toggleAttribute("inert", true)}
      data-theme={theme}
      style={theme === "light" ? LIGHT_THEME : undefined}
      className="bg-[var(--color-background-app)] p-[var(--spacing-24)] text-[var(--color-text-body)] pane-tablet:p-[var(--spacing-40)]"
    >
      <p className="text-body-sm-w500">{theme === "light" ? "Light" : "Dark"}</p>
      <div
        className={`mt-[var(--spacing-16)] rounded-[var(--radius-lg)] border bg-[var(--color-background-raised)] p-[var(--spacing-24)] ${RULE}`}
      >
        <p className="text-headline-sm text-[var(--color-text-title)]">Publish changes</p>
        <p className="mt-[var(--spacing-8)] text-body-md">
          Three components will update for every team.{" "}
          <span className="text-[var(--color-text-link)] underline underline-offset-4">
            Review them
          </span>
        </p>
        <p
          className={`mt-[var(--spacing-20)] flex items-center gap-[var(--spacing-10)] border-t pt-[var(--spacing-16)] text-body-md ${RULE}`}
        >
          <span className="size-[var(--spacing-10)] rounded-full bg-[var(--color-status-success)]" />
          All checks passed
        </p>
        <div className="mt-[var(--spacing-16)] flex gap-[var(--spacing-16)]">
          <Button className="outline outline-2 outline-offset-2 outline-[color:var(--color-button-focus-ring)]">
            Publish
          </Button>
          <Button variant="ghost">Cancel</Button>
        </div>
      </div>
    </div>
  );
}

function RoleTable() {
  const wide = "hidden pane-tablet:table-cell";
  const cell = "py-[var(--spacing-12)] pr-[var(--spacing-16)] text-left";
  return (
    <table aria-label="Color roles" className="mt-[var(--spacing-48)] w-full border-collapse">
      <thead>
        <tr className={`border-b ${RULE}`}>
          <th scope="col" className={TABLE_HEAD}>
            Role
          </th>
          {["Use for", "Light", "Dark"].map((name) => (
            <th key={name} scope="col" className={`${TABLE_HEAD} ${wide}`}>
              {name}
            </th>
          ))}
          <th scope="col" className={TABLE_HEAD}>
            <span className="sr-only">Copy</span>
          </th>
        </tr>
      </thead>
      {GROUPS.map(({ name, use, look, roles }, index) => (
        <tbody key={name} className="text-body-md">
          <GroupHeading name={name} use={use} columns={5} first={index === 0} />
          {roles.map(([role, useFor]) => (
            <tr key={role} className={`border-b last:border-b-0 ${RULE}`}>
              <th scope="row" className={`${cell} font-normal`}>
                <span className="block font-semibold">{role}</span>
                <code className={`block font-mono text-body-xs [overflow-wrap:anywhere] ${MUTED}`}>
                  {variableOf(role)}
                </code>
                <span className="block pane-tablet:hidden">
                  <span className={`block ${MUTED}`}>{useFor}</span>
                  <span className="mt-[var(--spacing-8)] grid gap-[var(--spacing-8)]">
                    <Swatch role={role} look={look} theme="light" />
                    <Swatch role={role} look={look} theme="dark" />
                  </span>
                </span>
              </th>
              <td className={`${cell} ${wide} ${MUTED}`}>{useFor}</td>
              <td className={`${cell} ${wide}`}>
                <Swatch role={role} look={look} theme="light" />
              </td>
              <td className={`${cell} ${wide}`}>
                <Swatch role={role} look={look} theme="dark" />
              </td>
              <td className="py-[var(--spacing-12)] text-right align-top pane-tablet:align-middle">
                <CopyButton text={variableOf(role)} />
              </td>
            </tr>
          ))}
        </tbody>
      ))}
    </table>
  );
}

/** The color as it is used: a surface, letters, an outline, or a dot. */
function Swatch({ role, look, theme }: { role: string; look: Look; theme: Theme }) {
  const color = colorOf(role, theme);
  const marks: Record<Look, ReactNode> = {
    fill: <span className="size-full" style={{ background: color }} />,
    text: (
      <span className="font-semibold" style={{ color }}>
        Aa
      </span>
    ),
    outline: (
      <span
        className="h-[var(--spacing-20)] w-[var(--spacing-24)] rounded-[var(--radius-sm)] border-2"
        style={{ borderColor: color }}
      />
    ),
    dot: <span className="size-[var(--spacing-14)] rounded-full" style={{ background: color }} />
  };
  return (
    <span className="flex items-center gap-[var(--spacing-12)] text-body-sm">
      <span
        aria-hidden
        className={`flex h-[var(--spacing-40)] w-[var(--spacing-48)] shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-md)] border ${RULE}`}
        style={{ background: colorOf("background.default", theme) }}
      >
        {marks[look]}
      </span>
      {paletteName(role, theme)}
    </span>
  );
}

function HowToUse() {
  return (
    <section aria-labelledby="how-to-use" className="mt-[var(--spacing-64)]">
      <h2 id="how-to-use" className="text-headline-md tracking-tight">
        How to use a role
      </h2>
      <CodeExamples
        examples={[
          { title: "Tailwind class", code: ['<div className="', "bg-background-raised", '">'] },
          { title: "CSS", code: ["background: ", "var(--color-background-raised)", ";"] }
        ]}
      />
      <p className={`mt-[var(--spacing-24)] text-body-md ${MUTED}`}>
        These are the most used roles. Find every role in{" "}
        <code className="font-mono text-body-sm text-[var(--color-text-primary)] [overflow-wrap:anywhere]">
          packages/tokens/dist/token-map.json
        </code>
        .
      </p>
    </section>
  );
}
