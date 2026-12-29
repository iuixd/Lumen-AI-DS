import { Canvas } from "@storybook/blocks";
import { useEffect, useRef, type ComponentProps } from "react";

/**
 * One token view, without the component-only toolbar and "Show code". The story
 * is in a frame, which does not grow by itself, so this gives the frame the
 * height of the story.
 */
export function FoundationSample({ of }: Pick<ComponentProps<typeof Canvas>, "of">) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fit = () => {
      const frame = ref.current?.querySelector("iframe");
      const story = frame?.contentDocument?.getElementById("storybook-root");
      if (!frame || !story?.offsetHeight) return;
      // The story's layout puts the same space below it as above it.
      const height = `${Math.ceil(story.offsetTop * 2 + story.offsetHeight)}px`;
      if (frame.style.height === height) return;
      frame.style.height = height;
      if (frame.parentElement) frame.parentElement.style.height = height;
    };
    // Fonts, the window, and the theme can change the height at any time.
    const timer = window.setInterval(fit, 250);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div ref={ref} className="lumen-foundation">
      <Canvas of={of} withToolbar={false} sourceState="none" />
    </div>
  );
}
