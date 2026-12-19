"use client";

import { Save } from "lucide-react";
import { useActionState, useState } from "react";
import { buttonStyles } from "@/components/buttonStyles";
import { inputStyle } from "@/features/auth/formStyles";
import { saveDisplayName } from "./actions";

type Props = { initialName: string; username: string };

export default function DisplayNameForm({ initialName, username }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const [state, action, pending] = useActionState(
    async (_previous: Awaited<ReturnType<typeof saveDisplayName>>, form: FormData) => {
      const result = await saveDisplayName(form);
      setDraft(null);
      return result;
    },
    { name: initialName, error: "", saved: false },
  );
  const name = draft ?? state.name;
  const tooLong = Array.from(name.trim()).length > 30;

  return (
    <form
      className="py-6 sm:py-8"
      action={action}
      aria-busy={pending}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="min-w-0 flex-1 font-mono text-sm font-medium text-heading">
          Display name
          <input
            name="displayName"
            className={inputStyle}
            autoComplete="nickname"
            placeholder={username}
            value={name}
            onChange={(event) => setDraft(event.target.value)}
            readOnly={pending}
            aria-describedby="name-help name-status"
            aria-invalid={tooLong}
          />
        </label>
        <button
          className={`${buttonStyles.primary} shrink-0 gap-2 py-2.5! disabled:cursor-not-allowed disabled:opacity-60`}
          disabled={pending || tooLong || name.trim() === initialName}
        >
          <Save size={16} aria-hidden />
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
      <p id="name-help" className="mt-2 text-sm text-muted">
        Use up to 30 characters or leave blank to use your username.
      </p>
      <p id="name-status" role="status" className="text-sm text-muted">
        {tooLong && "Use up to 30 characters."}
        {!pending && draft === null && state.error}
        {!pending && draft === null && state.saved && "Display name saved."}
      </p>
    </form>
  );
}
