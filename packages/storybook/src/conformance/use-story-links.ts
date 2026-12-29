import { useEffect, useState } from "react";

/** Story source path in the registry, to its page in this Storybook. */
export type StoryLinks = Record<string, string>;

interface StoryIndex {
  entries?: Record<string, { id: string; type: string; importPath: string }>;
}

/**
 * Reads Storybook's own index, because the registry stores file paths and not
 * story IDs. Without the index the source links still work, so a failure is
 * not shown.
 */
export function useStoryLinks(): StoryLinks {
  const [links, setLinks] = useState<StoryLinks>({});
  useEffect(() => {
    const request = new AbortController();
    fetch("./index.json", { signal: request.signal })
      .then((response) => (response.ok ? (response.json() as Promise<StoryIndex>) : null))
      .then((index) => {
        const found: StoryLinks = {};
        for (const { id, type, importPath } of Object.values(index?.entries ?? {})) {
          const path = importPath.replace(/^\.\.\/(ui|patterns)\//, "packages/$1/");
          found[path] ??= `./?path=/${type === "docs" ? "docs" : "story"}/${id}`;
        }
        setLinks(found);
      })
      .catch(() => {});
    return () => request.abort();
  }, []);
  return links;
}
