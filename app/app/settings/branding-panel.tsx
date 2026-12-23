"use client";

import { useActionState, useTransition, useState } from "react";
import type { BrandingState } from "./branding-actions";

type Action = (state: BrandingState, form: FormData) => Promise<BrandingState>;

const PRESETS = ["#2456e6", "#173a9e", "#0b1f4b", "#0f766e", "#334155", "#7c2d12", "#9f1239", "#5b21b6"];
const DEFAULT_ACCENT = "#2456e6";
/** Server accepts logos up to 5 MB; the browser still shrinks towards ~1 MB so documents stay light. */
const MAX_LOGO_BYTES = 5 * 1024 * 1024;
const SHRINK_TARGET_BYTES = 1024 * 1024;

function Note({ state }: { state: BrandingState }) {
  if (state.status === "saved") return <p role="status" className="settings-message saved">{state.message}</p>;
  if (state.status === "error") return <p role="alert" className="settings-message error">{state.message}</p>;
  return null;
}

/**
 * Shrink a logo in the browser so a normal phone/computer image just works:
 * downscale to at most 800px on the long side (smaller if still too heavy),
 * keeping PNG transparency. Files already small enough pass through untouched.
 */
async function shrinkLogo(file: File): Promise<File> {
  if (file.size <= SHRINK_TARGET_BYTES) return file;
  const bitmap = await createImageBitmap(file);
  try {
    for (const maxSide of [800, 600, 400, 256]) {
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(16, Math.round(bitmap.width * scale));
      canvas.height = Math.max(16, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) break;
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (blob && blob.size <= SHRINK_TARGET_BYTES) {
        return new File([blob], "logo.png", { type: "image/png" });
      }
    }
  } finally {
    bitmap.close();
  }
  return file;
}

/** Settings → Branding: the logo and accent colour on quotes, invoices, PDFs and emails. */
export function BrandingPanel({
  canEdit,
  name,
  logoUrl,
  accentColor,
  upload,
  remove,
  accent,
}: {
  canEdit: boolean;
  name: string;
  logoUrl: string | null;
  accentColor: string | null;
  upload: Action;
  remove: () => Promise<BrandingState>;
  accent: Action;
}) {
  const [uploadState, uploadAction, uploading] = useActionState(upload, { status: "idle" });
  const [accentState, accentAction, saving] = useActionState(accent, { status: "idle" });
  const [removeState, setRemoveState] = useState<BrandingState>({ status: "idle" });
  const [removing, startRemove] = useTransition();
  const [colour, setColour] = useState(accentColor ?? DEFAULT_ACCENT);
  const [preparing, setPreparing] = useState(false);
  const [logoNote, setLogoNote] = useState<string | null>(null);

  return (
    <section className="panel contacts-panel" aria-label="Branding">
      <div className="panel-heading">
        <div><h3>Branding</h3><p>Your logo and colour on quotes, invoices, their PDFs and emails.</p></div>
      </div>
      <div className="collection-panel">
        {/* eslint-disable-next-line @next/next/no-img-element -- the workspace's own stored logo */}
        {logoUrl ? <img className="quote-logo" src={logoUrl} alt={`${name} logo`} /> : <p className="form-hint">No logo yet: documents show your business name.</p>}
        {canEdit ? (
          <>
            <form
              className="contact-form"
              aria-label="Logo"
              onSubmit={async (event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                const file = form.get("logo");
                if (!(file instanceof File) || file.size === 0) return;
                setPreparing(true);
                setLogoNote(null);
                try {
                  const ready = await shrinkLogo(file);
                  if (ready.size > MAX_LOGO_BYTES) {
                    setLogoNote("That logo is over 5 MB even after shrinking. Please choose a smaller PNG or JPEG.");
                    return;
                  }
                  if (ready !== file) setLogoNote("We shrank your logo to fit — it will still look sharp on documents.");
                  form.set("logo", ready);
                } catch {
                  // Unreadable image: send as-is and let the server explain.
                } finally {
                  setPreparing(false);
                }
                uploadAction(form);
              }}
            >
              <Note state={uploadState} />
              <label className="settings-field">
                <span>Logo (PNG or JPEG)</span>
                <input type="file" name="logo" accept="image/png,image/jpeg" required />
                <small>PNG or JPEG up to 5 MB — large images are shrunk automatically before upload.</small>
              </label>
              {logoNote ? <p role="status" className="form-hint">{logoNote}</p> : null}
              <div className="row-buttons">
                <button type="submit" className="new-button" disabled={uploading || preparing}>
                  {preparing ? "Preparing…" : uploading ? "Uploading…" : logoUrl ? "Replace logo" : "Upload logo"}
                </button>
                {logoUrl ? (
                  <button
                    type="button"
                    className="link-button"
                    disabled={removing}
                    onClick={() => startRemove(async () => {
                      if (window.confirm("Remove the logo from your documents?")) setRemoveState(await remove());
                    })}
                  >
                    Remove logo
                  </button>
                ) : null}
              </div>
              <Note state={removeState} />
            </form>
            <form action={accentAction} className="contact-form" aria-label="Accent colour">
              <Note state={accentState} />
              <div className="settings-field">
                <span id="accent-colour-label">Accent colour for document titles</span>
                <div className="colour-field" role="group" aria-label="Accent colour picker">
                  <label className="colour-swatch" style={{ background: colour }} title="Pick a colour">
                    <input
                      type="color"
                      aria-label="Pick a colour"
                      value={/^#[0-9a-f]{6}$/i.test(colour) ? colour : DEFAULT_ACCENT}
                      onChange={(event) => setColour(event.target.value)}
                    />
                  </label>
                  <input
                    className="colour-hex"
                    name="accentColor"
                    aria-label="Accent colour for document titles"
                    value={colour}
                    onChange={(event) => setColour(event.target.value.trim().toLowerCase())}
                    pattern="#[0-9a-fA-F]{6}"
                    maxLength={7}
                    spellCheck={false}
                  />
                </div>
                <div className="colour-presets" aria-label="Suggested colours">
                  {PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={colour === preset ? "colour-preset selected" : "colour-preset"}
                      style={{ background: preset }}
                      aria-label={`Use ${preset}`}
                      aria-pressed={colour === preset}
                      onClick={() => setColour(preset)}
                    />
                  ))}
                </div>
                <small>Tap the swatch to pick any colour, or choose a suggested one. It must read clearly on white.</small>
              </div>
              <div className="row-buttons">
                <button type="submit" className="new-button" disabled={saving}>Save colour</button>
                {accentColor ? <button type="submit" name="clear" value="1" className="link-button" disabled={saving}>Use no colour</button> : null}
              </div>
            </form>
          </>
        ) : null}
      </div>
    </section>
  );
}
