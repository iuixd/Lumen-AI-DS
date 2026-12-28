import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCopied } from "./useCopied";

describe("useCopied", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows for two seconds, and starts again on another copy", () => {
    const { result } = renderHook(() => useCopied());
    expect(result.current[0]).toBe(false);
    act(() => result.current[1]());
    act(() => vi.advanceTimersByTime(1500));
    act(() => result.current[1]());
    act(() => vi.advanceTimersByTime(1500));
    expect(result.current[0]).toBe(true);
    act(() => vi.advanceTimersByTime(500));
    expect(result.current[0]).toBe(false);
  });

  it("leaves no timer when removed, or when the copy ends after that", () => {
    const { result, unmount } = renderHook(() => useCopied());
    act(() => result.current[1]());
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    act(() => result.current[1]());
    expect(vi.getTimerCount()).toBe(0);
  });
});
