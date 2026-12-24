import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { TextLink } from "./TextLink";

describe("TextLink", () => {
  it("is underlined by default, so color alone does not set it apart", () => {
    render(<TextLink href="#">Sign up</TextLink>);
    expect(screen.getByRole("link", { name: "Sign up" })).toHaveClass("underline");
  });

  it("can show its underline only on hover", () => {
    render(
      <TextLink href="#" underline="hover">
        Projects
      </TextLink>
    );
    const link = screen.getByRole("link", { name: "Projects" });
    expect(link).not.toHaveClass("underline");
    expect(link).toHaveClass("hover:underline");
  });
});
