import { LifeBuoy, Mail } from "lucide-react";
import { supportConfig } from "@/lib/support";

/**
 * Support surface (P0 trust pack draft).
 *
 * - Landing footer: renders a Support mailto link only when a real
 *   support email is configured; otherwise renders nothing rather
 *   than a placeholder link.
 * - Settings panel: always visible to signed-in users; shows the
 *   configured contact + hours/response promise, or an honest
 *   "being finalised" note until Voclain sets the address.
 */
export function SupportFooterLink() {
  const { email } = supportConfig();
  if (!email) return null;
  return <a href={`mailto:${email}`}>Support</a>;
}

export function SupportPanel() {
  const { email, hours, responsePromise } = supportConfig();
  return (
    <div className="panel settings-panel support-panel">
      <div className="support-panel-head">
        <span className="support-panel-icon" aria-hidden="true">
          <LifeBuoy size={18} strokeWidth={2} />
        </span>
        <div>
          <h3>Support</h3>
          <p>Questions, billing help or something not working — talk to us.</p>
        </div>
      </div>
      {email ? (
        <>
          <a className="support-panel-mail" href={`mailto:${email}`}>
            <Mail size={15} strokeWidth={2} aria-hidden="true" />
            {email}
          </a>
          {hours || responsePromise ? (
            <p className="support-panel-meta">
              {[hours, responsePromise].filter(Boolean).join(" · ")}
            </p>
          ) : null}
        </>
      ) : (
        <p className="support-panel-meta">
          Support contact is being finalised for the pilot. Until then, use the
          email address your invitation came from.
        </p>
      )}
    </div>
  );
}
