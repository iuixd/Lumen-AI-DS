import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { Button, buttonVariants } from "./components/button/Button";
import { Calendar } from "./components/calendar/Calendar";
import { RadioGroup, RadioGroupItem } from "./components/radio-group/RadioGroup";
import { Switch } from "./components/switch/Switch";
import { Tabs, TabsList, TabsTrigger } from "./components/tabs/Tabs";
import { Toggle } from "./components/toggle/Toggle";
import { SplitButton } from "./composite/SplitButton";
import { SideNav } from "./layout/SideNav";
import { Radio } from "./primitives/Radio";
import { SegmentedControl, SegmentedControlOption } from "./primitives/SegmentedControl";

/**
 * High contrast mode removes background colors and shadows. What only a fill
 * shows needs a border or a system color there, in `forced-colors:` classes.
 * jsdom does not apply media queries, so these tests read the classes.
 */
const classes = (element: Element | null | undefined) =>
  [...(element?.classList ?? [])].filter((name) => name.startsWith("forced-colors:"));

/** The system color of the border in this state, after `cn` removed what is overridden. */
function borderColor(element: Element, state?: string) {
  const colors = classes(element).filter((name) => name.includes("border-[color:"));
  const own = state && colors.find((name) => name.includes(state));
  return /color:(\w+)\]/.exec(own || colors.find((name) => !name.includes("data-")) || "")?.[1];
}

const show = (ui: ReactNode) => render(<>{ui}</>).container;

describe("what is selected, in high contrast mode", () => {
  it("has a highlight border in SegmentedControl, and the others have none that shows", () => {
    show(
      <SegmentedControl aria-label="Tone" defaultValue="a">
        <SegmentedControlOption value="a">A</SegmentedControlOption>
        <SegmentedControlOption value="b">B</SegmentedControlOption>
      </SegmentedControl>
    );
    expect(borderColor(screen.getByRole("radio", { name: "A" }))).toBe("Highlight");
    expect(borderColor(screen.getByRole("radio", { name: "B" }))).toBe("Canvas");
  });

  it("has a highlight border in SideNav, expanded and collapsed", () => {
    const nav = [
      {
        items: [
          { label: "Home", href: "#home", icon: <i /> },
          { label: "Projects", href: "#projects", icon: <i />, active: true }
        ]
      }
    ];
    for (const expanded of [true, false]) {
      const view = show(<SideNav nav={nav} expanded={expanded} />);
      expect(borderColor(view.querySelector('[href="#projects"]')!)).toBe("Highlight");
      expect(borderColor(view.querySelector('[href="#home"]')!)).toBe("Canvas");
    }
  });

  it("has a highlight border in Tabs and Toggle", () => {
    show(
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">A</TabsTrigger>
        </TabsList>
      </Tabs>
    );
    const tab = screen.getByRole("tab");
    expect(borderColor(tab)).toBe("Canvas");
    expect(borderColor(tab, "data-[state=active]")).toBe("Highlight");
    show(<Toggle defaultPressed>Bold</Toggle>);
    const toggle = screen.getByRole("button", { name: "Bold" });
    expect(borderColor(toggle)).toBe("Canvas");
    expect(borderColor(toggle, "data-[state=on]")).toBe("Highlight");
  });

  it("has a border on every selected day in Calendar", () => {
    const day = (date: number) => new Date(2026, 11, date);
    const calendar = show(
      <Calendar mode="range" month={day(1)} selected={{ from: day(8), to: day(10) }} />
    );
    for (const state of ["range-start", "range-middle", "range-end"]) {
      const button = calendar.querySelector(`[data-${state}="true"]`)!;
      expect(borderColor(button)).toBe("Highlight");
      expect(classes(button).join(" ")).toContain(`data-[${state}=true]:border-`);
    }
  });

  it("has a dot or knob in a system color in Radio, RadioGroup, and Switch", () => {
    const parts = [
      show(<Radio label="A" defaultChecked />).querySelector(".peer-checked\\:scale-100"),
      show(
        <RadioGroup defaultValue="a">
          <RadioGroupItem value="a" aria-label="A" />
        </RadioGroup>
      ).querySelector('[role="radio"] > [data-state="checked"]'),
      show(<Switch aria-label="A" defaultChecked />).querySelector('[role="switch"] > span')
    ];
    for (const part of parts) expect(classes(part).join(" ")).toContain("bg-[color:Highlight]");
  });
});

describe("a filled button, in high contrast mode", () => {
  const variants = [
    "default",
    "primary",
    "accent",
    "destructive",
    "neutral-solid",
    "outline",
    "secondary",
    "neutral"
  ] as const;
  it.each(variants)("has an edge in the %s style", (variant) => {
    show(<Button variant={variant}>Save</Button>);
    expect(screen.getByRole("button").className).toMatch(
      /(^|\s)(forced-colors:)?border(-\[1\.5px\])?(\s|$)/
    );
  });

  it("keeps the ghost and link styles without an edge, as in the other themes", () => {
    for (const variant of ["ghost", "link"] as const)
      expect(buttonVariants({ variant })).not.toContain("forced-colors:border");
  });

  it.each(["primary", "raised"] as const)("has an edge around a %s SplitButton", (variant) => {
    const button = show(
      <SplitButton variant={variant} dropdownLabel="More ways to save">
        Save
      </SplitButton>
    );
    expect(classes(button.firstElementChild)).toContain("forced-colors:border");
  });
});
