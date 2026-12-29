import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "./Button";
import * as PublicExports from "../../index";

describe("Button", () => {
  it("is exported from @lumen/ui's public entry point", () => {
    expect(PublicExports.Button).toBe(Button);
  });

  it("renders its label and calls onClick", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Click me</Button>);
    await userEvent.click(screen.getByRole("button", { name: "Click me" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("is disabled when disabled", () => {
    render(<Button disabled>Click me</Button>);
    expect(screen.getByRole("button", { name: "Click me" })).toBeDisabled();
  });

  it("supports preferred primary/md values and legacy default aliases", () => {
    const { rerender } = render(
      <Button variant="primary" size="md">
        Save
      </Button>
    );
    expect(screen.getByRole("button", { name: "Save" })).toHaveClass(
      "h-[var(--spacing-34)]",
      "bg-[var(--color-button-primary-bg)]"
    );
    rerender(
      <Button variant="default" size="default">
        Save
      </Button>
    );
    expect(screen.getByRole("button", { name: "Save" })).toHaveClass(
      "h-[var(--spacing-34)]",
      "bg-[var(--color-button-primary-bg)]"
    );
  });

  it("renders the framework-neutral leading and trailing icon slots", () => {
    render(
      <Button iconStart={<span data-testid="start" />} iconEnd={<span data-testid="end" />}>
        Save
      </Button>
    );
    const button = screen.getByRole("button", { name: "Save" });
    expect(button.firstElementChild).toBe(screen.getByTestId("start"));
    expect(button.lastElementChild).toBe(screen.getByTestId("end"));
  });

  it.each(["sm", "md", "lg", "xl"] as const)("supports preferred size=%s", (size) => {
    render(<Button size={size}>{size}</Button>);
    expect(screen.getByRole("button", { name: size })).toBeInTheDocument();
  });

  it("binds neutral's corrected hover treatment (dark fill + white text, not a light tint)", () => {
    render(<Button variant="neutral">Neutral</Button>);
    expect(screen.getByRole("button", { name: "Neutral" })).toHaveClass(
      "hover:bg-[var(--color-button-neutral-hover-bg)]",
      "hover:text-[var(--color-button-neutral-hover-on-action)]"
    );
  });

  it("draws one real outline on focus, not a shadow", () => {
    render(<Button variant="ghost">Cancel</Button>);
    const { className } = screen.getByRole("button", { name: "Cancel" });
    expect(className).toContain("focus-visible:outline-2");
    expect(className).not.toMatch(/focus-visible:ring/);
  });

  it.each(["default", "accent", "destructive", "neutral-solid", "outline"] as const)(
    "keeps a gap between the focus ring and the %s variant",
    (variant) => {
      render(<Button variant={variant}>Save</Button>);
      expect(screen.getByRole("button", { name: "Save" })).toHaveClass(
        "focus-visible:outline-offset-2"
      );
    }
  );

  it.each(["ghost", "secondary", "neutral"] as const)(
    "puts the focus ring on the edge of the %s variant",
    (variant) => {
      render(<Button variant={variant}>Cancel</Button>);
      const button = screen.getByRole("button", { name: "Cancel" });
      expect(button).toHaveClass("focus-visible:-outline-offset-1");
      expect(button).not.toHaveClass("focus-visible:outline-offset-2");
    }
  );

  it("binds the neutral-solid variant's dark-fill tokens", () => {
    render(<Button variant="neutral-solid">Neutral Solid</Button>);
    expect(screen.getByRole("button", { name: "Neutral Solid" })).toHaveClass(
      "bg-[var(--color-button-neutral-solid-bg)]",
      "text-[var(--color-button-neutral-solid-on-action)]",
      "hover:bg-[var(--color-button-neutral-solid-hover-bg)]"
    );
  });
});
