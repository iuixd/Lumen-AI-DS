import type { Meta, StoryObj } from "@storybook/react";
import registryJson from "../../ui/component-registry.json";
import { ConformanceDashboard } from "./ConformanceDashboard";
import type { ComponentRegistry } from "./conformance-dashboard";

const registry = registryJson as ComponentRegistry;

/**
 * Overview reads Lumen's component registry. Stories marked "Sample data" change
 * that data to show a state, so their numbers are not Lumen's results. Use the
 * theme switch in the toolbar to see each state in light and dark.
 */
const meta = {
  title: "Governance/Conformance Dashboard",
  component: ConformanceDashboard,
  parameters: { layout: "fullscreen", docs: { story: { height: "800px" } } },
  argTypes: { registry: { control: false } },
  tags: ["autodocs"]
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

// The states below are for review and testing. "!dev" keeps them out of the
// sidebar; the Docs page shows them, and the accessibility scan covers them.
const hidden = ["!dev"];

export const ExpandedRow: Story = { tags: hidden, args: { initialExpanded: ["accordion"] } };

export const Filtered: Story = {
  tags: hidden,
  args: { initialFilters: { evidence: "needs-attention" } }
};

export const NoResults: Story = {
  tags: hidden,
  args: { initialFilters: { query: "no such component" } }
};

export const Loading: Story = { tags: hidden, args: { loading: true } };

export const RegistryError: Story = {
  tags: hidden,
  args: { registry: { registryVersion: "1.0.0" } },
  decorators: sampleData
};

/** Two components without some evidence, and a registry without a date. */
export const MissingData: Story = {
  tags: hidden,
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
  tags: hidden,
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
  tags: hidden,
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

/** Checks the mirrored layout and Arabic numbers and dates. The text is not translated. */
export const RightToLeft: Story = {
  tags: hidden,
  args: { locale: "ar-EG" },
  decorators: [
    (StoryContent) => (
      <div dir="rtl">
        <StoryContent />
      </div>
    )
  ]
};
