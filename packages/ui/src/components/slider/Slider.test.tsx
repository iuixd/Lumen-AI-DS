import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { Slider } from "./Slider";
import * as PublicExports from "../../index";

beforeEach(() => {
  Element.prototype.hasPointerCapture = vi.fn();
  Element.prototype.setPointerCapture = vi.fn();
  Element.prototype.releasePointerCapture = vi.fn();
});

describe("Slider", () => {
  it("is exported from @lumen/ui's public entry point", () => {
    expect(PublicExports.Slider).toBe(Slider);
  });

  it("exposes slider semantics with the current value", () => {
    render(<Slider defaultValue={[40]} max={100} />);
    const thumb = screen.getByRole("slider");
    expect(thumb).toHaveAttribute("aria-valuenow", "40");
    expect(thumb).toHaveAttribute("aria-valuemax", "100");
  });

  it("renders one thumb per value for a range slider", () => {
    render(<Slider defaultValue={[25, 75]} max={100} />);
    expect(screen.getAllByRole("slider")).toHaveLength(2);
  });

  it("marks its thumb disabled when disabled", () => {
    render(<Slider defaultValue={[50]} disabled />);
    expect(screen.getByRole("slider")).toHaveAttribute("data-disabled");
  });

  it("names its thumb from aria-label or aria-labelledby", () => {
    const { rerender } = render(<Slider defaultValue={[50]} aria-label="Volume" />);
    expect(screen.getByRole("slider", { name: "Volume" })).toBeInTheDocument();
    rerender(
      <>
        <span id="brightness">Brightness</span>
        <Slider defaultValue={[50]} aria-labelledby="brightness" />
      </>
    );
    expect(screen.getByRole("slider", { name: "Brightness" })).toBeInTheDocument();
  });

  it("names a range slider as a group and each thumb on its own", () => {
    const { rerender } = render(<Slider defaultValue={[25, 75]} aria-label="Price" />);
    expect(screen.getByRole("group", { name: "Price" })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Minimum" })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Maximum" })).toBeInTheDocument();
    rerender(<Slider defaultValue={[25, 75]} aria-label="Price" thumbLabels={["Lowest", "Highest"]} />);
    expect(screen.getByRole("slider", { name: "Lowest" })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Highest" })).toBeInTheDocument();
  });

  it("tells screen readers that a disabled slider is disabled", () => {
    const { rerender } = render(<Slider defaultValue={[40]} disabled />);
    expect(screen.getByRole("slider")).toHaveAttribute("aria-disabled", "true");
    rerender(<Slider defaultValue={[40]} />);
    expect(screen.getByRole("slider")).not.toHaveAttribute("aria-disabled");
  });
});
