import type { ReactNode } from "react";
import { ExternalLinkIcon, TextLink } from "@lumen/ui";
import {
  EVIDENCE_COLUMNS,
  statusOf,
  type EvidenceReference,
  type RegistryComponent
} from "../conformance-dashboard";
import { Status } from "./status";
import type { StoryLinks } from "./use-story-links";

const SOURCE_URL = "https://github.com/iuixd/Lumen-AI-DS/blob/main/";

const CHECK_LABELS: Record<string, string> = {
  "axe-open": "Accessibility scan while open",
  "kbd-reach": "Reached by keyboard",
  "kbd-operate": "Operated by keyboard",
  "kbd-focus-visible": "Visible focus",
  "kbd-no-trap": "No keyboard trap",
  "kbd-focus-return": "Focus returns",
  "sr-name": "Accessible name",
  "sr-role": "Role",
  "sr-state": "State",
  "sr-announcements": "screen reader announcements",
  "sr-reading-order": "reading order"
};
const checkLabel = (id: string) => CHECK_LABELS[id] ?? id;

function SourceLink({ path }: { path: string }) {
  return (
    <TextLink
      href={`${SOURCE_URL}${path}`}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-[var(--spacing-24)] items-center gap-[var(--spacing-4)] break-all font-mono text-body-xs"
    >
      {path.split("/").pop()}
      <ExternalLinkIcon aria-hidden className="size-[var(--spacing-12)] shrink-0" />
      <span className="sr-only">(opens GitHub in a new tab)</span>
    </TextLink>
  );
}

function References({ items = [] }: { items?: EvidenceReference[] }) {
  if (items.length === 0) return null;
  return (
    <ul>
      {items.map(({ path }) => (
        <li key={path}>
          <SourceLink path={path} />
        </li>
      ))}
    </ul>
  );
}

export function EvidenceDetail({
  component,
  storyLinks
}: {
  component: RegistryComponent;
  storyLinks: StoryLinks;
}) {
  const automated = component.automatedAccessibility;
  const checks = (automated?.checks ?? []).filter(({ result }) => result !== "not-applicable");
  const passed = checks.filter(({ result }) => result === "pass").length;
  const notPassed = checks.filter(({ result }) => result !== "pass");
  const source = component.implementations?.react?.source;
  const storyHref = component.storybook?.references
    ?.map(({ path }) => storyLinks[path])
    .find(Boolean);

  const content: Partial<Record<string, ReactNode>> = {
    automatedAccessibility: (
      <>
        {checks.length > 0 && (
          <p>
            {passed} of {checks.length} checks pass.
          </p>
        )}
        {notPassed.length > 0 && (
          <p>Not passing: {notPassed.map(({ id }) => checkLabel(id)).join(", ")}.</p>
        )}
        {automated?.notes && <p>{automated.notes}</p>}
        {!automated?.notes && (automated?.notAutomated?.length ?? 0) > 0 && (
          <p>Needs a person: {automated?.notAutomated?.map(checkLabel).join(", ")}.</p>
        )}
      </>
    ),
    storybook: (
      <>
        {storyHref && (
          <TextLink
            href={storyHref}
            target="_top"
            className="inline-flex min-h-[var(--spacing-24)] items-center"
          >
            Open in Storybook
          </TextLink>
        )}
        <References items={component.storybook?.references} />
      </>
    ),
    tests: <References items={component.tests?.references} />,
    conformance: <References items={component.conformance?.references} />
  };

  return (
    <dl className="grid gap-x-[var(--spacing-24)] gap-y-[var(--spacing-16)] text-body-sm text-[var(--color-text-primary)] pane-tablet:grid-cols-2 pane-desktop:grid-cols-3">
      <div className="min-w-0">
        <dt className="text-label-md">React source</dt>
        <dd>{source ? <SourceLink path={source} /> : <Status value="missing" />}</dd>
      </div>
      {EVIDENCE_COLUMNS.map(({ key, label }) => (
        <div key={key} className="min-w-0">
          <dt className="text-label-md">{label}</dt>
          <dd className="flex flex-col items-start gap-[var(--spacing-4)]">
            <Status value={statusOf(component, key)} />
            {content[key]}
          </dd>
        </div>
      ))}
    </dl>
  );
}
