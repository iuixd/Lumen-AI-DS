import { CopyButton } from "../foundations/FoundationPage";

/** One command in a frame that wraps on a narrow screen, with a button that copies it. */
export function CopyCommand({ command }: { command: string }) {
  return (
    <span className="inline-flex max-w-full items-center gap-[var(--spacing-8)] rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-background-default)] py-[var(--spacing-2)] pe-[var(--spacing-2)] ps-[var(--spacing-12)]">
      <code
        dir="ltr"
        className="min-w-0 font-mono text-code-sm text-[var(--color-text-primary)] [overflow-wrap:anywhere]"
      >
        {command}
      </code>
      <CopyButton text={command} />
    </span>
  );
}
