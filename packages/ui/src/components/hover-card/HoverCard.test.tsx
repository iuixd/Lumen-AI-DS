import { describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "./HoverCard";
import * as PublicExports from "../../index";

describe("HoverCard", () => {
  it("is exported from @lumen/ui's public entry point", () => {
    expect(PublicExports.HoverCard).toBe(HoverCard);
    expect(PublicExports.HoverCardTrigger).toBeDefined();
    expect(PublicExports.HoverCardContent).toBeDefined();
  });

  it("is closed by default", () => {
    render(
      <HoverCard>
        <HoverCardTrigger>@lumen</HoverCardTrigger>
        <HoverCardContent>Card body</HoverCardContent>
      </HoverCard>
    );
    expect(screen.queryByText("Card body")).not.toBeInTheDocument();
  });

  it("opens on trigger hover", async () => {
    const user = userEvent.setup();
    render(
      <HoverCard openDelay={0}>
        <HoverCardTrigger>@lumen</HoverCardTrigger>
        <HoverCardContent>Card body</HoverCardContent>
      </HoverCard>
    );
    await user.hover(screen.getByText("@lumen"));
    await waitFor(() => expect(screen.getByText("Card body")).toBeInTheDocument());
  });

  it("renders open when defaultOpen is set", () => {
    render(
      <HoverCard defaultOpen>
        <HoverCardTrigger>@lumen</HoverCardTrigger>
        <HoverCardContent>Card body</HoverCardContent>
      </HoverCard>
    );
    expect(screen.getByText("Card body")).toBeInTheDocument();
  });

  describe("after Escape", () => {
    const pause = (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));
    const card = () => screen.queryByText("Card body");

    it("stays closed when the open timer was still running", async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn();
      render(
        <HoverCard defaultOpen openDelay={100} onOpenChange={onOpenChange}>
          <HoverCardTrigger href="#">@lumen</HoverCardTrigger>
          <HoverCardContent>Card body</HoverCardContent>
        </HoverCard>
      );
      await user.tab();
      await user.keyboard("{Escape}");
      expect(card()).not.toBeInTheDocument();
      await pause(250);
      expect(card()).not.toBeInTheDocument();
      expect(onOpenChange.mock.calls).toEqual([[false]]);
    });

    it("stays closed after the pointer moved into the card", async () => {
      const user = userEvent.setup();
      render(
        <HoverCard openDelay={100}>
          <HoverCardTrigger href="#">@lumen</HoverCardTrigger>
          <HoverCardContent>Card body</HoverCardContent>
        </HoverCard>
      );
      await user.hover(screen.getByText("@lumen"));
      await user.hover(await screen.findByText("Card body"));
      await user.keyboard("{Escape}");
      await pause(250);
      expect(card()).not.toBeInTheDocument();
    });

    it("opens again on the next focus", async () => {
      const user = userEvent.setup();
      render(
        <HoverCard defaultOpen openDelay={50}>
          <HoverCardTrigger href="#">@lumen</HoverCardTrigger>
          <HoverCardContent>Card body</HoverCardContent>
        </HoverCard>
      );
      await user.tab();
      await user.keyboard("{Escape}");
      await user.tab();
      await user.tab({ shift: true });
      expect(await screen.findByText("Card body")).toBeInTheDocument();
    });

    it("stays open when the consumer prevents Escape", async () => {
      const user = userEvent.setup();
      render(
        <HoverCard defaultOpen>
          <HoverCardTrigger href="#">@lumen</HoverCardTrigger>
          <HoverCardContent onEscapeKeyDown={(event) => event.preventDefault()}>
            Card body
          </HoverCardContent>
        </HoverCard>
      );
      await user.keyboard("{Escape}");
      expect(card()).toBeInTheDocument();
    });
  });
});
