import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, renderHook, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ToastProvider, useToast, type ToastItem } from "./Toast";

function wrapper({ children }: { children: React.ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}

/** The toast card containing `text`; `role="status"` is on the region around all cards. */
function toastCard(text: string) {
  return screen.getByText(text).closest<HTMLElement>('[data-slot="toast"]')!;
}

describe("Toast", () => {
  it("throws when useToast is used outside a ToastProvider", () => {
    const { result } = renderHook(() => {
      try {
        useToast();
        return null;
      } catch (error) {
        return error as Error;
      }
    });
    expect(result.current).toBeInstanceOf(Error);
  });

  it("announces toasts through one live region that exists before any toast does", () => {
    const { result } = renderHook(() => useToast(), { wrapper });
    const region = screen.getByRole("status");
    expect(region).toBeEmptyDOMElement();
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toHaveAttribute("aria-atomic", "false");

    act(() => {
      result.current.push({ title: "First" });
      result.current.push({ title: "Second" });
    });
    expect(screen.getByRole("status")).toBe(region);
    expect(region).toContainElement(screen.getByText("First"));
    expect(region).toContainElement(screen.getByText("Second"));
  });

  it("renders a pushed toast's title and description inside role=status", () => {
    const { result } = renderHook(() => useToast(), { wrapper });
    act(() => {
      result.current.push({ title: "Saved", description: "3 records updated", tone: "success" });
    });

    expect(screen.getByRole("status")).toContainElement(toastCard("Saved"));
    expect(screen.getByText("Saved")).toBeInTheDocument();
    expect(screen.getByText("3 records updated")).toBeInTheDocument();
  });

  describe.each<{ tone: ToastItem["tone"]; hasDefaultIcon: boolean }>([
    { tone: "info", hasDefaultIcon: true },
    { tone: "warning", hasDefaultIcon: true },
    { tone: "error", hasDefaultIcon: true },
    { tone: "success", hasDefaultIcon: false },
    { tone: "neutral", hasDefaultIcon: false },
    { tone: "celebration", hasDefaultIcon: true }
  ])("tone=$tone", ({ tone, hasDefaultIcon }) => {
    it(`${hasDefaultIcon ? "renders" : "omits"} a default status icon (Figma-evidenced tones only)`, () => {
      const { result } = renderHook(() => useToast(), { wrapper });
      act(() => {
        result.current.push({ title: "Message", tone });
      });

      const icon = toastCard("Message").querySelector('[aria-hidden="true"] svg');
      if (hasDefaultIcon) {
        expect(icon).not.toBeNull();
      } else {
        expect(icon).toBeNull();
      }
    });
  });

  it("renders a caller-supplied icon regardless of tone", () => {
    const { result } = renderHook(() => useToast(), { wrapper });
    act(() => {
      result.current.push({
        title: "Message",
        tone: "neutral",
        icon: <span data-testid="custom-icon" />
      });
    });
    expect(screen.getByTestId("custom-icon")).toBeInTheDocument();
  });

  it("renders the solid variant with a filled background instead of a left-border accent", () => {
    const { result } = renderHook(() => useToast(), { wrapper });
    act(() => {
      result.current.push({ title: "Files uploaded!", tone: "celebration", variant: "solid" });
    });
    const card = toastCard("Files uploaded!");
    expect(card).toHaveStyle({ background: "var(--color-background-toaster-systeminfo-bg)" });
    expect(card.style.borderLeftWidth).toBe("");
  });

  it("provides an accessible, keyboard-reachable close button that dismisses the toast", async () => {
    const user = userEvent.setup();
    const { result } = renderHook(() => useToast(), { wrapper });
    act(() => {
      result.current.push({ title: "Dismiss me" });
    });

    const closeButton = screen.getByRole("button", { name: "Dismiss notification" });
    expect(closeButton).toBeInTheDocument();
    await user.click(closeButton);
    // Dismiss now defers the actual unmount by `--duration-moderate` (200ms)
    // to let the exit fade play, rather than removing the toast instantly.
    await waitFor(() => expect(screen.queryByText("Dismiss me")).not.toBeInTheDocument());
  });

  describe("auto-dismiss timing", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it("auto-dismisses after the 6-second toast duration", () => {
      const { result } = renderHook(() => useToast(), { wrapper });
      act(() => {
        result.current.push({ title: "Times out" });
      });
      expect(screen.getByText("Times out")).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(5999);
      });
      expect(screen.getByText("Times out")).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(1);
      });
      // Exit-fade defer: the toast unmounts `--duration-moderate` (200ms)
      // after the dismiss timer fires, not on the same tick.
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(screen.queryByText("Times out")).not.toBeInTheDocument();
    });

    it("pauses the dismiss timer on hover and resumes on mouse leave", () => {
      const { result } = renderHook(() => useToast(), { wrapper });
      act(() => {
        result.current.push({ title: "Hover pauses me" });
      });

      const card = toastCard("Hover pauses me");
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      fireEvent.mouseEnter(card);

      // Fully past the original 6s mark, but paused for the last 3s of it —
      // should still be present.
      act(() => {
        vi.advanceTimersByTime(4000);
      });
      expect(screen.getByText("Hover pauses me")).toBeInTheDocument();

      fireEvent.mouseLeave(card);
      // ~3s remained when paused.
      act(() => {
        vi.advanceTimersByTime(2999);
      });
      expect(screen.getByText("Hover pauses me")).toBeInTheDocument();
      act(() => {
        vi.advanceTimersByTime(1);
      });
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(screen.queryByText("Hover pauses me")).not.toBeInTheDocument();
    });

    it("pauses the dismiss timer on keyboard focus and resumes on blur", () => {
      const { result } = renderHook(() => useToast(), { wrapper });
      act(() => {
        result.current.push({ title: "Focus pauses me" });
      });

      const card = toastCard("Focus pauses me");
      fireEvent.focus(card);
      act(() => {
        vi.advanceTimersByTime(6000);
      });
      expect(screen.getByText("Focus pauses me")).toBeInTheDocument();

      fireEvent.blur(card);
      act(() => {
        vi.advanceTimersByTime(6000);
      });
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(screen.queryByText("Focus pauses me")).not.toBeInTheDocument();
    });

    it("stays while its close button has focus, even after the pointer passes over it", () => {
      const { result } = renderHook(() => useToast(), { wrapper });
      act(() => {
        result.current.push({ title: "Still in use" });
      });
      const card = toastCard("Still in use");
      const closeButton = screen.getByRole("button", { name: "Dismiss notification" });

      act(() => closeButton.focus());
      fireEvent.mouseEnter(card);
      fireEvent.mouseLeave(card);
      act(() => {
        vi.advanceTimersByTime(20000);
      });
      expect(closeButton).toHaveFocus();

      act(() => closeButton.blur());
      act(() => {
        vi.advanceTimersByTime(6000);
      });
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(screen.queryByText("Still in use")).not.toBeInTheDocument();
    });

    it("stays paused when the browser window loses focus while the toast has it", () => {
      const { result } = renderHook(() => useToast(), { wrapper });
      act(() => {
        result.current.push({ title: "Window switched" });
      });
      const closeButton = screen.getByRole("button", { name: "Dismiss notification" });
      act(() => closeButton.focus());
      // A window blur fires on the element, which stays document.activeElement.
      fireEvent.blur(closeButton);
      act(() => {
        vi.advanceTimersByTime(20000);
      });
      expect(closeButton).toHaveFocus();
    });
  });

  describe("returning focus", () => {
    function Page() {
      const { push } = useToast();
      return (
        <>
          <button onClick={() => push({ title: "Saved" })}>Save</button>
          <button>Last</button>
        </>
      );
    }

    it("returns focus to where it was when a toast is closed from the keyboard", async () => {
      const user = userEvent.setup();
      render(<Page />, { wrapper });
      await user.click(screen.getByRole("button", { name: "Save" }));
      await user.tab();
      await user.tab();
      expect(screen.getByRole("button", { name: "Dismiss notification" })).toHaveFocus();

      await user.keyboard("{Enter}");
      expect(screen.getByRole("button", { name: "Last" })).toHaveFocus();
      await waitFor(() => expect(screen.queryByText("Saved")).not.toBeInTheDocument());
      expect(screen.getByRole("button", { name: "Last" })).toHaveFocus();
    });

    it("skips a toast that is closing, so focus is not lost when it is removed", async () => {
      const user = userEvent.setup();
      render(<Page />, { wrapper });
      await user.click(screen.getByRole("button", { name: "Save" }));
      const dismiss = screen.getByRole("button", { name: "Dismiss notification" });
      await user.tab();
      await user.tab();
      expect(dismiss).toHaveFocus();
      await user.keyboard("{Enter}");
      // Still fading out: Tab from the last control must not go back into it.
      expect(dismiss).toBeInTheDocument();
      await user.tab();
      expect(dismiss).not.toHaveFocus();
    });

    it("still returns focus after the user moves between toasts", async () => {
      const user = userEvent.setup();
      render(<Page />, { wrapper });
      const save = screen.getByRole("button", { name: "Save" });
      await user.click(save);
      await user.click(save);
      await user.tab();
      await user.tab();
      await user.tab();
      expect(screen.getAllByRole("button", { name: "Dismiss notification" })[1]).toHaveFocus();
      await user.keyboard("{Enter}");
      expect(screen.getByRole("button", { name: "Last" })).toHaveFocus();
    });

    it("does not move focus when a toast is dismissed while focus is elsewhere", async () => {
      const user = userEvent.setup();
      const { result } = renderHook(() => useToast(), {
        wrapper: ({ children }) => (
          <ToastProvider>
            <input aria-label="Name" />
            {children}
          </ToastProvider>
        )
      });
      act(() => {
        result.current.push({ title: "Saved" });
      });
      await user.click(screen.getByRole("textbox", { name: "Name" }));
      act(() => {
        result.current.dismiss(result.current.toasts[0]!.id);
      });
      await waitFor(() => expect(screen.queryByText("Saved")).not.toBeInTheDocument());
      expect(screen.getByRole("textbox", { name: "Name" })).toHaveFocus();
    });
  });
});
