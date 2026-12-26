"use client";

import { startTransition, useActionState, type FormEvent } from "react";

/**
 * useActionState that keeps what the user typed. React empties a form after its action runs,
 * even when the server answers with an error; submitting by hand avoids that.
 * `action` stays on the form so it still works before the page's script has loaded.
 */
export function useFormAction<S>(fn: (state: S | undefined, f: FormData) => Promise<S | undefined>) {
  const [state, action, pending] = useActionState<S | undefined, FormData>(fn, undefined);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  };
  return [state, { action, onSubmit }, pending] as const;
}
