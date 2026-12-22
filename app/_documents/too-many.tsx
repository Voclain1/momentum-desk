import { PublicFooter } from "./public-shell";

/** Shown when one address opens public pages too quickly (lib/security/rate-limit.ts). */
export function TooManyRequests({ retryAfter }: { retryAfter: number }) {
  return (
    <main className="public-page">
      <section className="panel no-access public-state-card" role="alert"><strong>Too many requests.</strong><p>
        Please wait {retryAfter < 90 ? "a minute" : `${Math.ceil(retryAfter / 60)} minutes`} and try again.
      </p></section>
      <PublicFooter />
    </main>
  );
}
