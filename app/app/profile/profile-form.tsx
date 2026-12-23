"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient, authErrorMessage } from "@/lib/auth/client";

export function ProfileForm({ initialName }: { initialName: string }) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ kind: "saved" | "error"; text: string } | null>(null);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setMessage({ kind: "error", text: "Your name cannot be empty." });
      return;
    }
    setPending(true);
    setMessage(null);
    const { error } = await authClient.updateUser({ name: trimmed });
    setPending(false);
    if (error) {
      setMessage({ kind: "error", text: authErrorMessage(error) });
      return;
    }
    setName(trimmed);
    setMessage({ kind: "saved", text: "Profile saved." });
    router.refresh();
  }

  return (
    <form className="settings-form" onSubmit={save}>
      {message ? (
        <p role={message.kind === "error" ? "alert" : "status"} className={`settings-message ${message.kind}`}>
          {message.text}
        </p>
      ) : null}
      <fieldset disabled={pending}>
        <label className="settings-field">
          <span>Your name</span>
          <input
            name="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
            maxLength={120}
            required
          />
          <small>Shown in your greeting, tasks and team list.</small>
        </label>
        <button type="submit" className="new-button settings-save">
          {pending ? "Saving…" : "Save profile"}
        </button>
      </fieldset>
    </form>
  );
}
