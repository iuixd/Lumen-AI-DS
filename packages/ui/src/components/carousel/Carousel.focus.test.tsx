import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Carousel, CarouselNext, CarouselPrevious } from "./Carousel";

// jsdom has no layout, so Embla cannot scroll there. This stands in for it.
const embla = vi.hoisted(() => {
  const listeners = new Set<(api: unknown) => void>();
  const api = {
    slide: 0,
    canScrollPrev: () => api.slide > 0,
    canScrollNext: () => api.slide < 1,
    scrollPrev: () => api.show(0),
    scrollNext: () => api.show(1),
    on: (_event: string, listener: (api: unknown) => void) => listeners.add(listener),
    off: (_event: string, listener: (api: unknown) => void) => listeners.delete(listener),
    show: (slide: number) => {
      api.slide = slide;
      listeners.forEach((listener) => listener(api));
    }
  };
  return api;
});
vi.mock("embla-carousel-react", () => ({ default: () => [() => {}, embla] }));

const button = (name: string) => screen.getByRole("button", { name });

describe("Carousel focus", () => {
  beforeEach(() => {
    embla.slide = 0;
    render(
      <Carousel aria-label="Examples">
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
    );
  });

  it("moves to the other button when the pressed one reaches the end", () => {
    button("Next slide").focus();
    act(() => embla.show(1));
    expect(button("Next slide")).toBeDisabled();
    expect(button("Previous slide")).toHaveFocus();
    act(() => embla.show(0));
    expect(button("Next slide")).toHaveFocus();
  });

  it("does not take focus from elsewhere", () => {
    act(() => embla.show(1));
    expect(document.body).toHaveFocus();
  });
});
