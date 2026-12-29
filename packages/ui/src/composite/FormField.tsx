import { cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";

type FieldProps = {
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false" | "grammar" | "spelling";
  "aria-required"?: boolean | "true" | "false";
};

/**
 * Label, hint, and error for one field. The child whose `id` equals `htmlFor`
 * is described by the hint or error, and is exposed as required and invalid.
 * Its own `aria-*` props win. Set these props yourself when the field is nested
 * inside another element.
 */
export function FormField({
  label,
  htmlFor,
  hint,
  error,
  required,
  children
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}) {
  const messageId = error || hint ? `${htmlFor}-message` : undefined;
  const isField = isValidElement(children) && (children.props as FieldProps).id === htmlFor;
  const field = children as ReactElement<FieldProps>;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-label-lg font-medium text-[var(--color-text-title)]">
        {label}
        {required && <span className="text-[var(--color-status-error)]"> *</span>}
      </label>
      {isField
        ? cloneElement(field, {
            "aria-describedby":
              [field.props["aria-describedby"], messageId].filter(Boolean).join(" ") || undefined,
            "aria-invalid": field.props["aria-invalid"] ?? (error ? true : undefined),
            "aria-required": field.props["aria-required"] ?? (required || undefined)
          })
        : children}
      {hint && !error && (
        <p id={messageId} className="text-label-md text-[var(--color-text-muted)]">
          {hint}
        </p>
      )}
      {error && (
        <p id={messageId} role="alert" className="text-label-md text-[var(--color-text-danger)]">
          {error}
        </p>
      )}
    </div>
  );
}
