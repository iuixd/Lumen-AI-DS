/**
 * The choices of the filter beside the sidebar search. The groups in the sidebar
 * already sort components by purpose, so these answer another question: which
 * components show an error, or an empty list? Each story gets its tags from its
 * name, so a new story appears in the filter without extra work.
 */
const TAGS: [tag: string, name: RegExp][] = [
  ["Disabled", /disabled/i],
  ["Empty", /empty/i],
  ["Error", /error|fail|invalid/i],
  ["Loading", /loading|uploading|skeleton|live progress/i],
  ["Long text", /long content/i],
  ["Open", /\bopen (state|by default)\b/i],
  ["Small screen", /small viewport|mobile|responsive/i]
];

export function filterTags(title = "", name = ""): string[] {
  const tags = TAGS.filter(([, pattern]) => pattern.test(name)).map(([tag]) => tag);
  // These show how the documentation or a report looks, not a component.
  if (/^(Governance|Foundations)/.test(title)) return [];
  if (title.startsWith("AI Components/") || name === "AI") tags.push("AI");
  return tags;
}
