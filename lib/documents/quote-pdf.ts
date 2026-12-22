import { readFile } from "node:fs/promises";
import { join } from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, type PDFFont, type PDFPage, rgb } from "pdf-lib";
import { formatMoney, money } from "@/lib/money";
import {
  dateText,
  discountText,
  partyLines,
  quantityText,
  taxLineLabel,
  taxLinesOf,
  taxText,
} from "./present";

/**
 * A quote as a PDF (spec §7.5), drawn from the same copied snapshot as the
 * web view (lib/documents/present.ts). Phase 5 elevated layout: seller
 * identity first, calm tabular amounts, contained text (wrap at words,
 * ellipsis only for bounded strings). DejaVu Sans is embedded (subset) so
 * every currency
 * sign prints (₦, ₵, ₹, ₸ …). Right-to-left and complex scripts are not
 * shaped yet.
 */

export interface QuotePdfData {
  number: string;
  revision: number;
  status: string;
  currency: string;
  taxMode: string;
  issuedOn: Date;
  expiresOn: Date;
  recipientName: string | null;
  recipientEmail: string | null;
  customerSnapshot: unknown;
  notes: string | null;
  terms: string | null;
  subtotalMinor: bigint;
  discountMinor: bigint;
  taxMinor: bigint;
  totalMinor: bigint;
  taxLines: unknown;
  acceptedAt: Date | null;
  items: {
    description: string;
    quantityMilli: bigint;
    unit: string | null;
    unitPriceMinor: bigint;
    discountKind: string;
    discountValue: bigint;
    taxName: string | null;
    taxMilliPercent: number | null;
    netMinor: bigint;
  }[];
}

const FONT_DIR = join(process.cwd(), "lib/documents/fonts");
let fonts: Promise<[Uint8Array, Uint8Array]> | null = null;
const loadFonts = () =>
  (fonts ??= Promise.all([readFile(join(FONT_DIR, "DejaVuSans.ttf")), readFile(join(FONT_DIR, "DejaVuSans-Bold.ttf"))]));

const A4 = { width: 595.28, height: 841.89 };
const MARGIN = 48;
const INK = rgb(0x16 / 255, 0x21 / 255, 0x3d / 255);
const MUTED = rgb(0x68 / 255, 0x73 / 255, 0x8f / 255);
const RULE = rgb(0xe3 / 255, 0xe9 / 255, 0xf7 / 255);
const BLUE = rgb(0x24 / 255, 0x56 / 255, 0xe6 / 255);
const BLUE_DEEP = rgb(0x17 / 255, 0x3a / 255, 0x9e / 255);
const NAVY = rgb(0x0b / 255, 0x1f / 255, 0x4b / 255);
const TINT = rgb(0xee / 255, 0xf3 / 255, 0xff / 255);
const TINT_SOFT = rgb(0xf7 / 255, 0xf9 / 255, 0xff / 255);
const PAID = rgb(0x1d / 255, 0x5c / 255, 0x43 / 255);

/** Splits text into lines that fit `width`, keeping the author's line breaks; very long words are cut. */
export function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const out: string[] = [];
  for (const paragraph of text.replace(/\r\n?/g, "\n").split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const candidate = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= width) {
        line = candidate;
        continue;
      }
      if (line) out.push(line);
      let rest = word;
      while (font.widthOfTextAtSize(rest, size) > width) {
        let cut = rest.length - 1;
        while (cut > 1 && font.widthOfTextAtSize(rest.slice(0, cut), size) > width) cut--;
        out.push(rest.slice(0, cut));
        rest = rest.slice(cut);
      }
      line = rest;
    }
    out.push(line);
  }
  return out;
}

/** What a document's PDF shows besides the shared parts (lines, totals, notes, terms). */
export interface PdfLayout {
  title: string;
  /** A warning in the top right, e.g. "DRAFT — not sent to the customer". */
  stamp?: string;
  facts: [string, string][];
  /** Rows after the total, e.g. paid and balance due; the flag marks a grand row. */
  extraTotals?: [string, string, boolean][];
  /** Sections before notes and terms, e.g. how to pay. */
  sections?: [string, string | null][];
  /** A closing line, e.g. "Accepted on …". */
  closing?: string;
}

export type DocumentPdfData = Omit<QuotePdfData, "number" | "revision" | "status" | "expiresOn" | "acceptedAt" | "issuedOn">;

export async function renderQuotePdf(quote: QuotePdfData, options: PdfSeller): Promise<Uint8Array> {
  const { locale } = options;
  return renderDocumentPdf(quote, {
    title: `Quote ${quote.number}${quote.revision > 1 ? ` (revision ${quote.revision})` : ""}`,
    stamp: quote.status === "draft" ? "DRAFT — not sent to the customer" : undefined,
    facts: [["Issued", dateText(quote.issuedOn, locale)], ["Valid until", dateText(quote.expiresOn, locale)]],
    closing: quote.status === "accepted" && quote.acceptedAt ? `Accepted on ${dateText(quote.acceptedAt, locale)}.` : undefined,
  }, options);
}

/** How the seller appears: name, and optionally its logo and accent colour (lib/branding). */
export interface PdfSeller {
  seller: string;
  locale: string;
  logo?: { bytes: Uint8Array; type: "image/png" | "image/jpeg" } | null;
  accentColor?: string | null;
}

const hexColor = (hex: string) => rgb(parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255);

/** One contained line: ellipsis-truncate a bounded string to `width` (never split layout). */
function fit(value: string, font: PDFFont, size: number, width: number): string {
  if (font.widthOfTextAtSize(value, size) <= width) return value;
  let cut = value.length;
  while (cut > 1 && font.widthOfTextAtSize(`${value.slice(0, cut).trimEnd()}…`, size) > width) cut--;
  return `${value.slice(0, cut).trimEnd()}…`;
}

export async function renderDocumentPdf(quote: DocumentPdfData, layout: PdfLayout, { seller, locale, logo, accentColor }: PdfSeller): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const [regularBytes, boldBytes] = await loadFonts();
  const regular = await pdf.embedFont(regularBytes, { subset: true });
  const bold = await pdf.embedFont(boldBytes, { subset: true });
  const { title } = layout;
  pdf.setTitle(`${title} — ${seller}`);
  pdf.setAuthor(seller);
  pdf.setCreator("MomentumDesk");
  pdf.setProducer("MomentumDesk");
  pdf.setCreationDate(new Date(0));
  pdf.setModificationDate(new Date(0));

  const show = (minor: bigint) => formatMoney(money(minor, quote.currency), locale);
  const customer = partyLines(quote.customerSnapshot, locale);
  const inclusive = quote.taxMode === "inclusive";
  const contentWidth = A4.width - 2 * MARGIN;

  let page: PDFPage = pdf.addPage([A4.width, A4.height]);
  let y = A4.height - MARGIN;

  const text = (value: string, x: number, at: number, { size = 9, font = regular, color = INK, align = "left" as "left" | "right" } = {}) => {
    const drawX = align === "right" ? x - font.widthOfTextAtSize(value, size) : x;
    page.drawText(value, { x: drawX, y: at, size, font, color });
  };
  const rule = (at: number) => page.drawLine({ start: { x: MARGIN, y: at }, end: { x: A4.width - MARGIN, y: at }, thickness: 0.6, color: RULE });
  /** Starts a new page when `height` does not fit; returns whether it did. */
  const ensure = (height: number) => {
    if (y - height >= MARGIN + 24) return false;
    page = pdf.addPage([A4.width, A4.height]);
    y = A4.height - MARGIN;
    return true;
  };

  // Header: seller and title on the left, dates on the right.
  if (layout.stamp) {
    text(fit(layout.stamp, bold, 8, contentWidth * 0.62), A4.width - MARGIN, y, { size: 8, font: bold, color: rgb(0xbe / 255, 0x12 / 255, 0x3c / 255), align: "right" });
  }
  const accent = accentColor ? hexColor(accentColor) : BLUE_DEEP;
  // Accent bar across the top edge: seller colour where set, MomentumDesk blue otherwise.
  page.drawRectangle({ x: 0, y: A4.height - 7, width: A4.width, height: 7, color: accent });
  page.drawRectangle({ x: 0, y: A4.height - 7, width: A4.width / 3, height: 7, color: accentColor ? accent : NAVY });
  if (logo) {
    const image = logo.type === "image/png" ? await pdf.embedPng(logo.bytes) : await pdf.embedJpg(logo.bytes);
    // Fit within 150 × 48 points, keeping its proportions.
    const scale = Math.min(150 / image.width, 48 / image.height, 1);
    const height = image.height * scale;
    page.drawImage(image, { x: MARGIN, y: y - height + 9, width: image.width * scale, height });
    y -= height + 4;
  }
  for (const line of wrap(seller, bold, 12, contentWidth * 0.58).slice(0, 2)) {
    text(line, MARGIN, y, { size: 12, font: bold, color: NAVY });
    y -= 15;
  }
  y -= 7;
  for (const line of wrap(title, bold, 19, contentWidth * 0.58).slice(0, 2)) {
    text(line, MARGIN, y, { size: 19, font: bold, color: accent });
    y -= 23;
  }
  y += 9;
  const facts: [string, string][] = [...layout.facts, ["Currency", quote.currency]];
  // Labels right-aligned against the widest value, so long dates never collide.
  const valueWidth = Math.max(...facts.map(([, value]) => bold.widthOfTextAtSize(value, 9)));
  const factsBoxWidth = valueWidth + 92;
  page.drawRectangle({
    x: A4.width - MARGIN - factsBoxWidth, y: y + 20 - facts.length * 13, width: factsBoxWidth, height: facts.length * 13 + 16,
    color: TINT_SOFT, borderColor: RULE, borderWidth: 0.7,
  });
  facts.forEach(([label, value], index) => {
    const at = y + 14 - index * 13;
    text(label, A4.width - MARGIN - valueWidth - 22, at, { size: 7.5, font: bold, color: MUTED, align: "right" });
    text(value, A4.width - MARGIN - 12, at, { font: bold, align: "right" });
  });
  y -= 34;
  rule(y);
  y -= 20;

  // Parties.
  const partyTop = y;
  text("FOR", MARGIN, y, { size: 7.5, font: bold, color: BLUE_DEEP });
  y -= 13;
  for (const line of wrap(customer.name, bold, 10, contentWidth / 2 - 14).slice(0, 2)) {
    text(line, MARGIN, y, { size: 10, font: bold, color: NAVY });
    y -= 13;
  }
  y += 13;
  for (const line of [...customer.address, ...(customer.taxId ? [`Tax ID: ${customer.taxId}`] : [])]) {
    for (const part of wrap(line, regular, 9, contentWidth / 2 - 10)) {
      y -= 12;
      text(part, MARGIN, y);
    }
  }
  if (quote.recipientName && quote.recipientName !== customer.displayName) {
    let right = partyTop;
    text("ATTENTION", MARGIN + contentWidth / 2, right, { size: 7.5, font: bold, color: BLUE_DEEP });
    right -= 13;
    text(fit(quote.recipientName, regular, 9, contentWidth / 2 - 6), MARGIN + contentWidth / 2, right);
    if (quote.recipientEmail) text(fit(quote.recipientEmail, regular, 9, contentWidth / 2 - 6), MARGIN + contentWidth / 2, right - 12);
    y = Math.min(y, right - 12);
  }
  y -= 24;

  // Lines table.
  // Number columns are as wide as their widest value; the description takes
  // what is left, so large amounts never overlap.
  const gap = 10;
  const taxWidth = 60;
  const widest = (header: string, values: string[]) =>
    Math.max(bold.widthOfTextAtSize(header, 7.5), ...values.map((value) => regular.widthOfTextAtSize(value, 9)));
  const amountWidth = widest("Amount", quote.items.map((item) => show(item.netMinor)));
  const discountWidth = widest("Discount", quote.items.map((item) => discountText(item, show)));
  const unitPriceWidth = widest("Unit price", quote.items.map((item) => show(item.unitPriceMinor)));
  const quantityWidth = widest("Qty", quote.items.map((item) => quantityText(item.quantityMilli, item.unit)));
  const amountRight = A4.width - MARGIN;
  const taxLeft = amountRight - amountWidth - gap - taxWidth;
  const discountRight = taxLeft - gap;
  const unitPriceRight = discountRight - discountWidth - gap;
  const quantityRight = unitPriceRight - unitPriceWidth - gap;
  const columns = {
    description: MARGIN,
    quantity: quantityRight,
    unitPrice: unitPriceRight,
    discount: discountRight,
    tax: taxLeft,
    amount: amountRight,
  };
  const descriptionWidth = Math.max(90, quantityRight - quantityWidth - gap - MARGIN);
  const tableHeader = () => {
    page.drawRectangle({ x: MARGIN - 8, y: y - 7, width: contentWidth + 16, height: 22, color: TINT });
    text("Description", columns.description, y, { size: 7.5, font: bold, color: MUTED });
    text("Qty", columns.quantity, y, { size: 7.5, font: bold, color: MUTED, align: "right" });
    text("Unit price", columns.unitPrice, y, { size: 7.5, font: bold, color: MUTED, align: "right" });
    text("Discount", columns.discount, y, { size: 7.5, font: bold, color: MUTED, align: "right" });
    text("Tax", columns.tax, y, { size: 7.5, font: bold, color: MUTED });
    text("Amount", columns.amount, y, { size: 7.5, font: bold, color: MUTED, align: "right" });
    y -= 18;
  };
  tableHeader();
  quote.items.forEach((item, itemIndex) => {
    const description = wrap(item.description, regular, 9, descriptionWidth);
    const tax = wrap(taxText(item), regular, 8, taxWidth);
    const height = Math.max(description.length, tax.length) * 11 + 8;
    if (ensure(height)) tableHeader();
    if (itemIndex % 2 === 1) {
      page.drawRectangle({ x: MARGIN - 8, y: y - height + 11, width: contentWidth + 16, height: height, color: TINT_SOFT });
    }
    description.forEach((line, index) => text(line, columns.description, y - index * 11));
    text(quantityText(item.quantityMilli, item.unit), columns.quantity, y, { align: "right" });
    text(show(item.unitPriceMinor), columns.unitPrice, y, { align: "right" });
    text(discountText(item, show), columns.discount, y, { align: "right" });
    tax.forEach((line, index) => text(line, columns.tax, y - index * 11, { size: 8 }));
    text(show(item.netMinor), columns.amount, y, { font: bold, align: "right" });
    y -= height - 3;
    rule(y + 8);
    y -= 3;
  });

  // Totals.
  const totals: [string, string, boolean][] = [
    [`Subtotal${inclusive ? " (including tax)" : ""}`, show(quote.subtotalMinor), false],
    ...(quote.discountMinor > 0n ? [["Discounts included", show(quote.discountMinor), false] as [string, string, boolean]] : []),
    ...taxLinesOf(quote.taxLines).map((tax) => [taxLineLabel(tax, inclusive, show), show(BigInt(tax.taxMinor)), false] as [string, string, boolean]),
    [`Total (${quote.currency})`, show(quote.totalMinor), true],
    ...(layout.extraTotals ?? []),
  ];
  ensure(totals.length * 15 + 20);
  y -= 8;
  for (const [label, value, grand] of totals) {
    if (grand) {
      y -= 9;
      page.drawRectangle({ x: A4.width - MARGIN - 268, y: y - 9, width: 276, height: 28, color: TINT, borderColor: RULE, borderWidth: 0.7 });
    }
    const valueW = (grand ? bold : regular).widthOfTextAtSize(value, grand ? 11.5 : 9);
    text(fit(label, grand ? bold : regular, grand ? 11 : 9, 258 - valueW - 14), A4.width - MARGIN - 258, y, { size: grand ? 11 : 9, font: grand ? bold : regular, color: grand ? NAVY : MUTED });
    text(value, A4.width - MARGIN - (grand ? 8 : 0), y, { size: grand ? 11.5 : 9, font: grand ? bold : regular, color: grand ? NAVY : INK, align: "right" });
    y -= grand ? 27 : 14;
  }

  // Notes and terms.
  for (const [heading, body] of [...(layout.sections ?? []), ["NOTES", quote.notes], ["TERMS", quote.terms]] as [string, string | null][]) {
    if (!body) continue;
    y -= 10;
    ensure(30);
    text(heading, MARGIN, y, { size: 7.5, font: bold, color: BLUE_DEEP });
    y -= 13;
    for (const line of wrap(body, regular, 9, contentWidth)) {
      ensure(12);
      text(line, MARGIN, y);
      y -= 12;
    }
  }

  if (layout.closing) {
    y -= 10;
    ensure(20);
    text(fit(layout.closing, bold, 9.5, contentWidth), MARGIN, y, { size: 9.5, font: bold, color: PAID });
  }

  // Footer on every page.
  const pages = pdf.getPages();
  pages.forEach((p, index) => {
    p.drawLine({ start: { x: MARGIN, y: MARGIN - 8 }, end: { x: A4.width - MARGIN, y: MARGIN - 8 }, thickness: 0.6, color: RULE });
    // A1 Ascending M mark, small, at the footer's left (powered-by, subtle).
    const markX = MARGIN;
    const markY = MARGIN - 26;
    const seg = (x1: number, y1: number, x2: number, y2: number) =>
      p.drawLine({ start: { x: markX + x1, y: markY + y1 }, end: { x: markX + x2, y: markY + y2 }, thickness: 1.7, color: BLUE, lineCap: 1 });
    seg(2, 0, 2, 10); seg(2, 10, 6.5, 5.5); seg(6.5, 5.5, 11, 12); seg(11, 12, 11, 0);
    p.drawCircle({ x: markX + 13.5, y: markY + 13.5, size: 1.6, color: BLUE });
    p.drawText("Sent with MomentumDesk", { x: MARGIN + 20, y: MARGIN - 22, size: 7, font: regular, color: MUTED });
    const fullFooter = `${title} · ${seller} · page ${index + 1} of ${pages.length}`;
    const footer = regular.widthOfTextAtSize(fullFooter, 7) <= contentWidth * 0.55
      ? fullFooter
      : `${title} · page ${index + 1} of ${pages.length}`;
    p.drawText(footer, {
      x: A4.width - MARGIN - regular.widthOfTextAtSize(footer, 7), y: MARGIN - 22, size: 7, font: regular, color: MUTED,
    });
  });

  return pdf.save();
}
