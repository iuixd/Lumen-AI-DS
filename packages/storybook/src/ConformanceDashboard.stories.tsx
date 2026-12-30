import type { Meta, StoryObj } from "@storybook/react";
import registryJson from "../../ui/component-registry.json";
import { ConformanceDashboard } from "./ConformanceDashboard";
import firstRecord from "../../../kpi/records/2026-W53.json";
import definitions from "../../../kpi/definitions.json";
import type { ComponentRegistry } from "./conformance-dashboard";
import type { KpiRecord, KpiResult } from "./kpi-dashboard";

const registry = registryJson as ComponentRegistry;

/**
 * For review and testing only: readers use the "Maturity and conformance" page.
 * "!dev" keeps these stories out of the sidebar, and the accessibility scan
 * covers them. docs/storybook-guidelines.md lists their addresses.
 */
const meta = {
  title: "Governance/Conformance Dashboard",
  component: ConformanceDashboard,
  parameters: { layout: "fullscreen" },
  // One fixed record and day, so a new weekly record does not change every story.
  args: { kpis: { definitions, records: [firstRecord] }, now: firstRecord.collectedAt },
  tags: ["!dev"]
} satisfies Meta<typeof ConformanceDashboard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Keeps a reader from taking a changed registry for Lumen's real results. */
const sampleData: NonNullable<Story["decorators"]> = [
  (StoryContent) => (
    <>
      <aside
        aria-label="Sample data"
        className="border-b border-[var(--color-border-default)] bg-[var(--color-badge-light-blue-bg)] px-[var(--spacing-16)] py-[var(--spacing-8)] text-center font-interface text-body-sm text-[var(--color-badge-light-blue-text)]"
      >
        Sample data. These are not Lumen&apos;s results.
      </aside>
      <StoryContent />
    </>
  )
];

export const Overview: Story = {};

export const ExpandedRow: Story = { args: { initialExpanded: ["accordion"] } };

export const Filtered: Story = {
  args: { initialFilters: { evidence: "needs-attention" } }
};

export const NoResults: Story = {
  args: { initialFilters: { query: "no such component" } }
};

export const Loading: Story = { args: { loading: true } };

export const RegistryError: Story = {
  args: { registry: { registryVersion: "1.0.0" } },
  decorators: sampleData
};

/** Two components without some evidence, and a registry without a date. */
export const MissingData: Story = {
  args: {
    registry: {
      ...registry,
      generatedAt: undefined,
      components: registry.components.map((component, index) =>
        index === 0
          ? { ...component, tests: undefined, conformance: undefined }
          : index === 1
            ? { ...component, storybook: undefined, implementations: undefined }
            : component
      )
    }
  },
  decorators: sampleData
};

/** Failing evidence, and components at different lifecycle stages. */
export const FailingEvidence: Story = {
  args: {
    registry: {
      ...registry,
      components: registry.components.map((component, index) => ({
        ...component,
        lifecycle: index % 3 === 0 ? "beta" : component.lifecycle,
        ...(index === 4 && {
          automatedAccessibility: {
            ...component.automatedAccessibility,
            status: "fail",
            checks: component.automatedAccessibility?.checks?.map((check) =>
              check.id === "kbd-focus-visible" ? { ...check, result: "fail" } : check
            )
          }
        })
      }))
    }
  },
  decorators: sampleData
};

export const AllClear: Story = {
  args: {
    registry: {
      ...registry,
      components: registry.components.map((component) => ({
        ...component,
        accessibility: { ...component.accessibility, status: "documented" },
        storybook: { ...component.storybook, status: "verified" },
        tests: { ...component.tests, status: "verified" },
        conformance: { ...component.conformance, status: "verified" }
      }))
    }
  },
  decorators: sampleData
};

const daysBefore = (day: string, count: number) =>
  new Date(Date.parse(day) - count * 86_400_000).toISOString().slice(0, 10);
const sampleRecord = (day: string, week: string, values: Record<string, Partial<KpiResult>>) => ({
  ...(firstRecord as KpiRecord),
  week,
  collectedAt: `${day}T09:00:00.000Z`,
  values: Object.fromEntries(
    Object.entries(firstRecord.values as Record<string, KpiResult>).map(([id, value]) => [
      id,
      {
        ...value,
        ...(value.period && { period: { from: daysBefore(day, 7), to: daysBefore(day, 1) } }),
        ...values[id]
      }
    ])
  )
});
const noData = { status: "missing", value: null, of: undefined, reason: "GitHub did not answer." };

/**
 * Four weeks: better and worse values, a gap, a changed calculation, an old last
 * record, and a breakdown with a new and a removed document.
 */
export const KpiHistory: Story = {
  args: {
    kpis: {
      definitions,
      records: [
        sampleRecord("2027-01-04", "2027-W01", {
          "agent-reading": { value: 46100 },
          "hardcoded-values": { definitionVersion: 2, value: 90 }
        }),
        sampleRecord("2027-01-11", "2027-W02", {
          "components-with-tests": { value: 77 },
          "agent-reading": { value: 44800 },
          "ci-pass-rate": noData as Partial<KpiResult>
        }),
        sampleRecord("2027-01-18", "2027-W03", {
          "components-with-tests": { value: 77 },
          "agent-reading": {
            value: 41200,
            parts: [
              { file: "docs/component-architecture.md", value: 9100 },
              { file: "docs/design-tokens.md", value: 9600 },
              { file: "docs/accessibility.md", value: 8700 },
              { file: "docs/changelog.md", value: 5200 },
              { file: "docs/project-governance.md", value: 4300 },
              { file: "docs/example-removed.md", value: 4300 }
            ]
          },
          "ci-pass-rate": { value: 120, of: 150 }
        }),
        sampleRecord("2027-01-25", "2027-W04", {
          "automated-accessibility-violations": { value: 2 },
          "components-with-tests": { value: 79 },
          "agent-reading": {
            value: 39400,
            parts: [
              { file: "docs/component-architecture.md", value: 9100 },
              { file: "docs/design-tokens.md", value: 7100 },
              { file: "docs/accessibility.md", value: 8700 },
              { file: "docs/changelog.md", value: 7400 },
              { file: "docs/project-governance.md", value: 4300 },
              { file: "docs/example-new.md", value: 2800 }
            ]
          },
          "ci-pass-rate": { value: 100, of: 140 },
          "figma-mapping": noData as Partial<KpiResult>
        })
      ]
    },
    now: "2027-02-04T09:00:00Z",
    initialKpis: ["ci-pass-rate", "agent-reading"]
  },
  decorators: sampleData
};

/** The first record has no breakdown, and the details say so. */
export const KpiDetails: Story = { args: { initialKpis: ["ci-pass-rate", "agent-reading"] } };

export const NoKpiRecord: Story = {
  args: { kpis: { definitions, records: [] } },
  decorators: sampleData
};

export const KpiError: Story = {
  args: { kpis: { definitions: { kpis: [] }, records: [] } },
  decorators: sampleData
};

/** Checks the mirrored layout and Arabic numbers and dates. The text is not translated. */
export const RightToLeft: Story = {
  args: { locale: "ar-EG" },
  decorators: [
    (StoryContent) => (
      <div dir="rtl">
        <StoryContent />
      </div>
    )
  ]
};
