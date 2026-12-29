import { Controls, Heading, Markdown, Primary, Stories, Title, useOf } from "@storybook/blocks";
import { INTRO_LINES } from "./intro-lines";

/**
 * The page of every component without its own MDX file. The order is the same as
 * on the Foundations pages: what it is for, how it looks, then the details.
 */
export function DocsPage() {
  const { preparedMeta } = useOf("meta", ["meta"]);
  const { docs, component } = {
    docs: preparedMeta.parameters.docs,
    component: preparedMeta.component
  };
  const intro = INTRO_LINES[preparedMeta.title.split("/").pop() ?? ""];
  const notes: string | undefined =
    docs?.description?.component ??
    docs?.extractComponentDescription?.(component, preparedMeta.parameters);

  return (
    <>
      <Title />
      {intro && <p className="lumen-docs-intro">{intro}</p>}
      <Primary />
      <Heading>Props</Heading>
      <Controls />
      <Stories title="Examples" includePrimary={false} />
      {notes && (
        <>
          <Heading>Notes</Heading>
          <Markdown>{notes}</Markdown>
        </>
      )}
    </>
  );
}
