"use client";

import { useState } from "react";
import { authClient, authErrorMessage } from "@/lib/auth/client";

export function SignOutButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    setPending(true);
    setError("");
    try {
      const { error: signOutError } = await authClient.signOut();
      if (signOutError) {
        setError(authErrorMessage(signOutError));
        setPending(false);
        return;
      }
      // Hard navigation, not router.push: the workspace shell is cached by
      // the client router, so a soft push could leave the signed-in UI on
      // screen until a manual refresh (Voclain, Dec 23 2026).
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- hard navigation is the fix
      window.location.assign("/sign-in");
    } catch {
      setError("Something went wrong. Please try again.");
      setPending(false);
    }
  }

  return (
    <>
      <button type="button" className="sign-out" onClick={signOut} disabled={pending}>
        {pending ? "Signing out…" : "Sign out"}
      </button>
      {error ? (
        <span role="alert" className="sign-out-error">
          {error}
        </span>
      ) : null}
    </>
  );
}
