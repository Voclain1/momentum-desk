import type { EmailMessage } from "./index";

/**
 * The HTML version of every transactional email (spec M7), made from its
 * plain text so the two never disagree. Paragraphs are separated by blank
 * lines; a paragraph ending "label: https://…" becomes a button. Emails
 * about a business's documents carry its logo and accent colour.
 */

export interface EmailBrand {
  name: string;
  /** Absolute URL of the logo, or null. */
  logoUrl: string | null;
  accentColor: string | null;
}

const escape = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const URL_PATTERN = /https?:\/\/[^\s<>"']+/g;
const linkify = (escaped: string, color: string) =>
  escaped.replace(URL_PATTERN, (url) => `<a href="${url}" style="color:${color};text-decoration:underline;text-underline-offset:2px;overflow-wrap:normal;word-break:normal">${url}</a>`);

export function renderEmailHtml(message: Pick<EmailMessage, "subject" | "text" | "brand">): string {
  const accent = message.brand?.accentColor ?? "#2456e6";
  const paragraphs = message.text.split(/\n{2,}/).map((block) => block.trim()).filter(Boolean);
  const body = paragraphs
    .map((block) => {
      const action = /^(.{3,80}?):\s*(https?:\/\/\S+)$/.exec(block);
      if (action && !action[1].includes("\n")) {
        const [, label, url] = action;
        return (
          `<p style="margin:26px 0 14px"><a href="${escape(url)}" style="background:${accent};color:#ffffff;padding:14px 26px;border-radius:999px;text-decoration:none;display:inline-block;font-weight:700;font-size:15px;box-shadow:0 8px 18px rgba(23,58,158,0.28)">${escape(label)}</a></p>` +
          `<p style="margin:0 0 16px;font-size:12px;line-height:1.55;color:#68738f;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Or open this link: ${linkify(escape(url), accent)}</p>`
        );
      }
      return `<p style="margin:0 0 16px;overflow-wrap:normal;word-break:normal">${linkify(escape(block), accent).replace(/\n/g, "<br>")}</p>`;
    })
    .join("");
  const brand = message.brand;
  const header = brand?.logoUrl
    ? `<img src="${escape(brand.logoUrl)}" alt="${escape(brand.name)}" style="max-height:52px;max-width:190px;display:block;object-fit:contain">`
    : `<strong style="font-size:17px;letter-spacing:-0.02em;color:${brand ? accent : "#16213d"}">${escape(brand?.name ?? "MomentumDesk")}</strong>`;
  return [
    "<!doctype html>",
    `<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escape(message.subject)}</title></head>`,
    `<body style="margin:0;padding:0;background:#eef1fb">`,
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef1fb"><tr><td align="center" style="padding:28px 14px">`,
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:24px;border-top:5px solid ${accent};box-shadow:0 14px 34px rgba(23,58,158,0.14)">`,
    `<tr><td style="padding:28px 30px 6px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">${header}</td></tr>`,
    `<tr><td style="padding:10px 30px 12px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:#16213d">${body}</td></tr>`,
    `<tr><td style="padding:14px 30px 26px;border-top:1px solid #e3e9f7;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:12px;color:#68738f">${brand ? `Sent by ${escape(brand.name)} with MomentumDesk.` : "Sent with MomentumDesk."}</td></tr>`,
    `</table></td></tr></table></body></html>`,
  ].join("");
}
