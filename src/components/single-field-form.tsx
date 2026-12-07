"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/actions";
import { ChevronRightIcon } from "./icons";
import { field, primaryButton } from "./ui";

interface SingleFieldFormProps {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  name: string;
  label: string;
  submitLabel: string;
  pendingLabel: string;
  type?: "text" | "password";
  autoComplete?: string;
  maxLength?: number;
}

export function SingleFieldForm({
  action,
  name,
  label,
  submitLabel,
  pendingLabel,
  type = "text",
  autoComplete,
  maxLength,
}: SingleFieldFormProps) {
  const [state, formAction, pending] = useActionState(action, {});
  const errorId = `${name}-error`;

  return (
    <form action={formAction} className="flex w-full max-w-sm flex-col gap-2">
      <label htmlFor={name} className="text-ink-2">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required
        autoFocus
        autoComplete={autoComplete}
        maxLength={maxLength}
        aria-invalid={Boolean(state.error)}
        aria-describedby={state.error ? errorId : undefined}
        className={field}
      />
      {state.error && (
        <p id={errorId} role="alert" className="font-mono text-xl leading-6 text-alert">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={`${primaryButton} mt-2 self-start`}>
        <ChevronRightIcon className="text-sm" />
        {pending ? pendingLabel : submitLabel}
      </button>
    </form>
  );
}
