import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Input } from "../components/input/Input";
import { FormField } from "./FormField";

describe("FormField", () => {
  it("describes the field with its hint and exposes it as required", () => {
    render(
      <FormField label="Email" htmlFor="email" hint="Never shared." required>
        <Input id="email" />
      </FormField>
    );
    const field = screen.getByLabelText(/Email/);
    expect(field).toHaveAccessibleDescription("Never shared.");
    expect(field).toBeRequired();
    expect(field).not.toHaveAttribute("aria-invalid");
  });

  it("exposes an error as invalid and describes the field with it", () => {
    render(
      <FormField label="Email" htmlFor="email" hint="Never shared." error="Enter an email.">
        <Input id="email" />
      </FormField>
    );
    const field = screen.getByLabelText("Email");
    expect(field).toBeInvalid();
    expect(field).toHaveAccessibleDescription("Enter an email.");
    expect(screen.getByRole("alert")).toHaveTextContent("Enter an email.");
  });

  it("keeps the field's own ARIA props", () => {
    render(
      <FormField label="Email" htmlFor="email" error="Enter an email.">
        <Input id="email" aria-invalid={false} aria-describedby="other" />
      </FormField>
    );
    const field = screen.getByLabelText("Email");
    expect(field).toHaveAttribute("aria-invalid", "false");
    expect(field).toHaveAttribute("aria-describedby", "other email-message");
  });

  it("leaves a child that is not the field unchanged", () => {
    render(
      <FormField label="Email" htmlFor="email" error="Enter an email.">
        <div data-testid="wrapper">
          <Input id="email" />
        </div>
      </FormField>
    );
    expect(screen.getByTestId("wrapper")).not.toHaveAttribute("aria-invalid");
  });

  it("adds no ARIA props without a hint, error, or required", () => {
    render(
      <FormField label="Email" htmlFor="email">
        <Input id="email" />
      </FormField>
    );
    const field = screen.getByLabelText("Email");
    for (const name of ["aria-describedby", "aria-invalid", "aria-required"])
      expect(field).not.toHaveAttribute(name);
  });
});
