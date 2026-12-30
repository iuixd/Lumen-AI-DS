import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { Grid, type GridColumns } from "./Grid";

const gridOf = (columns?: number | GridColumns) =>
  render(<Grid columns={columns}>x</Grid>).container.firstElementChild as HTMLElement;

describe("Grid", () => {
  it("keeps a number of columns on every screen", () => {
    expect(gridOf().style.gridTemplateColumns).toBe("repeat(12, minmax(0, 1fr))");
    expect(gridOf(3).style.gridTemplateColumns).toBe("repeat(3, minmax(0, 1fr))");
  });

  it("uses the width before for a width that is left out", () => {
    const { style } = gridOf({ tablet: 2 });
    expect(style.gridTemplateColumns).toBe("");
    expect(style.getPropertyValue("--grid-tracks")).toBe("repeat(1, minmax(0, 1fr))");
    expect(style.getPropertyValue("--grid-tracks-tablet")).toBe("repeat(2, minmax(0, 1fr))");
    expect(style.getPropertyValue("--grid-tracks-desktop")).toBe("repeat(2, minmax(0, 1fr))");
  });
});
