import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CodeBlock } from "./CodeBlock";

// Shiki's first codeToHtml() call in a given test-file run has to load its
// grammar/theme bundles from scratch, which can comfortably exceed
// testing-library's default 1000ms waitFor/findBy timeout — bump it well
// past that instead of chasing flakiness.
const SHIKI_TIMEOUT = 10000;

describe("CodeBlock", () => {
  it(
    "renders the code text once Shiki finishes highlighting",
    async () => {
      render(<CodeBlock code="SELECT 1;" language="sql" />);
      expect(await screen.findByText(/SELECT/, {}, { timeout: SHIKI_TIMEOUT })).toBeInTheDocument();
    },
    SHIKI_TIMEOUT + 5000
  );

  it("shows the language in the header when no filename is given", () => {
    render(<CodeBlock code="SELECT 1;" language="sql" />);
    expect(screen.getByText("sql")).toBeInTheDocument();
  });

  it("shows the filename in the header when one is given", () => {
    render(<CodeBlock code="SELECT 1;" language="sql" filename="renewals.sql" />);
    expect(screen.getByText("renewals.sql")).toBeInTheDocument();
  });

  it(
    "defaults to sql when no language is given",
    async () => {
      render(<CodeBlock code="SELECT 1;" />);
      expect(screen.getByText("sql")).toBeInTheDocument();
      expect(await screen.findByText(/SELECT/, {}, { timeout: SHIKI_TIMEOUT })).toBeInTheDocument();
    },
    SHIKI_TIMEOUT + 5000
  );

  it(
    "highlights a different language (TSX) via real tokenization",
    async () => {
      render(<CodeBlock code="const x: number = 1;" language="tsx" />);
      expect(await screen.findByText(/const/, {}, { timeout: SHIKI_TIMEOUT })).toBeInTheDocument();
    },
    SHIKI_TIMEOUT + 5000
  );

  it(
    "prefixes each line with its line number when showLineNumbers is set",
    async () => {
      const { container } = render(
        <CodeBlock code={"SELECT 1;\nSELECT 2;"} language="sql" showLineNumbers />
      );
      await waitFor(() => expect(container.querySelectorAll(".line")).toHaveLength(2), { timeout: SHIKI_TIMEOUT });
      expect(container.querySelector(".lm-code-block-line-numbers")).toBeInTheDocument();
    },
    SHIKI_TIMEOUT + 5000
  );

  it(
    "marks the requested lines as highlighted",
    async () => {
      const { container } = render(
        <CodeBlock code={"SELECT 1;\nSELECT 2;\nSELECT 3;"} language="sql" highlightLines={[2]} />
      );
      await waitFor(() => expect(container.querySelectorAll(".line")).toHaveLength(3), { timeout: SHIKI_TIMEOUT });
      expect(container.querySelectorAll(".line-highlighted")).toHaveLength(1);
    },
    SHIKI_TIMEOUT + 5000
  );

  it(
    "applies Shiki's dark colors in the dark theme",
    async () => {
      const { container } = render(<CodeBlock code="SELECT 1;" language="sql" />);
      await waitFor(() => expect(container.querySelector(".lm-code-block .shiki .line span")).not.toBeNull(), {
        timeout: SHIKI_TIMEOUT
      });
      const token = container.querySelector<HTMLElement>(".lm-code-block .shiki .line span")!;
      expect(token.style.getPropertyValue("--shiki-dark")).not.toBe("");

      const styles = document.getElementById("lm-code-block-styles") as HTMLStyleElement;
      const darkRule = [...styles.sheet!.cssRules].find(
        (rule): rule is CSSStyleRule =>
          rule instanceof CSSStyleRule && rule.style.color === "var(--shiki-dark, inherit)"
      );
      expect(darkRule).toBeDefined();
      expect(darkRule!.style.getPropertyPriority("color")).toBe("important");
      document.documentElement.setAttribute("data-theme", "dark");
      expect(token.matches(darkRule!.selectorText)).toBe(true);
      document.documentElement.removeAttribute("data-theme");
      expect(token.matches(darkRule!.selectorText)).toBe(false);
    },
    SHIKI_TIMEOUT + 5000
  );

  describe("Copy action", () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it(
      "copies the raw code to the clipboard and shows a temporary 'Copied' confirmation",
      async () => {
        const user = userEvent.setup();
        const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
        render(<CodeBlock code="SELECT 1;" language="sql" />);
        await user.click(screen.getByRole("button", { name: "Copy code" }));
        await waitFor(() => expect(writeText).toHaveBeenCalledWith("SELECT 1;"), { timeout: SHIKI_TIMEOUT });
        expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
      },
      SHIKI_TIMEOUT + 5000
    );
  });

  it("names the scroll container and makes it a Tab stop when the code overflows", () => {
    vi.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(500);
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(100);
    render(<CodeBlock code="SELECT 1;" filename="report.sql" />);
    expect(screen.getByRole("group", { name: "report.sql code" })).toHaveAttribute("tabindex", "0");
    vi.restoreAllMocks();
  });
});
