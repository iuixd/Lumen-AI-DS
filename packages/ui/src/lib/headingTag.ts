export interface HeadingLevelProps {
  /**
   * The title's heading level, so that people who use a screen reader can jump
   * to it. Use the level that follows the headings around it.
   * Without it, `AlertTitle` has level 5 and `CardTitle` is plain text.
   */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
}

/** The element for a title. Typed as `div`: the props and the ref are the same for each tag. */
export const headingTag = (level: HeadingLevelProps["headingLevel"]) =>
  (level ? `h${level}` : "div") as "div";
