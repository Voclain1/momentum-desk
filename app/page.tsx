import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  Check,
  ClipboardCheck,
  Clock,
  Download,
  FileText,
  HandCoins,
  House,
  LockKeyhole,
  Mail,
  Plus,
  ReceiptText,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { Logo } from "./_components/logo";

export const metadata: Metadata = {
  title: "MomentumDesk — AI Revenue Operations for growing businesses",
  description:
    "Turn enquiries into collected revenue. Leads, pipeline, quotes, invoices, payments, receivables and collections in one workspace, with draft-only AI help.",
  openGraph: {
    title: "MomentumDesk — AI Revenue Operations for growing businesses",
    description:
      "Lead to pipeline to quote to invoice to payment to collection — one desk for turning enquiries into revenue.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "MomentumDesk — AI Revenue Operations for growing businesses",
    description:
      "Lead to pipeline to quote to invoice to payment to collection — one desk for turning enquiries into revenue.",
  },
};

const currentYear = new Date().getFullYear();

const journey = ["Lead", "Pipeline", "Quote", "Invoice", "Payment", "Receivables", "Collection"];

const steps = [
  {
    title: "Capture the enquiry",
    body: "Add leads by hand or import them by CSV, keep contacts and notes together, and see every opportunity in one pipeline.",
  },
  {
    title: "Send a quote they can accept",
    body: "Build quotes from your catalogue with per-currency prices. Your customer opens a private link, reviews the PDF and accepts with an emailed code.",
  },
  {
    title: "Invoice and get paid",
    body: "Turn an accepted quote into an invoice, or invoice directly. Customers pay from the invoice link through your own payment provider account.",
  },
  {
    title: "Follow up without the chase",
    body: "See what is outstanding by age and currency, record promises to pay, and send polite reminders that stop the moment an invoice is paid.",
  },
];

const tools = [
  { icon: UserPlus, name: "Leads", body: "Enquiries, contacts, activities and follow-up tasks in one place." },
  { icon: TrendingUp, name: "Pipeline", body: "One board from first conversation to won or lost, with totals per currency." },
  { icon: FileText, name: "Quotes", body: "Catalogue pricing, revisions, private links, acceptance evidence and PDFs." },
  { icon: ReceiptText, name: "Invoices", body: "Gapless numbers at issue, clear status, and documents that stay as sent." },
  { icon: Wallet, name: "Payments", body: "Manual payments, or online payment into your own provider account." },
  { icon: HandCoins, name: "Receivables", body: "Who owes what, how old it is, and what has already been collected." },
  { icon: Clock, name: "Collections", body: "Owners, promises to pay and scheduled reminders with an easy opt-out." },
  { icon: Sparkles, name: "Momentum AI", body: "Draft summaries, next steps and follow-up emails. It drafts; your team decides.", deep: true },
];

const customerPoints = [
  "A private link for every quote and invoice — no account needed for your customer",
  "Acceptance confirmed with an emailed 6-digit code, with the evidence kept on record",
  "A clean PDF of every document, with your logo and accent colour",
  "Pay from the invoice page, and reminders stop as soon as payment lands",
];

const trust = [
  {
    icon: Users,
    title: "Roles that match the job",
    body: "Owner, admin, sales, finance and member roles, so people see the work their job needs — and not the rest.",
  },
  {
    icon: LockKeyhole,
    title: "Your workspace stays yours",
    body: "Every workspace is isolated in the app and again in the database, with an audit log of who did what.",
  },
  {
    icon: ShieldCheck,
    title: "Money goes to you",
    body: "Connect your own Paystack or Stripe account. Customer payments go to your business, never through MomentumDesk.",
  },
  {
    icon: Download,
    title: "Leave with your data",
    body: "Export your whole workspace, erase a customer's personal data on request, and close the workspace when you choose.",
  },
];

const faqs = [
  {
    q: "Who is MomentumDesk for?",
    a: "Service-led and B2B businesses that quote, invoice and chase payment by hand — agencies, contractors, consultants, installers, training and logistics businesses, and B2B suppliers.",
  },
  {
    q: "Is it an accounting system?",
    a: "No. MomentumDesk runs the path from enquiry to collected cash. It is not a general ledger, payroll or inventory system, and it does not try to be your marketing platform either.",
  },
  {
    q: "How do customer payments work?",
    a: "You connect your own Paystack or Stripe account, and your customer pays from the public invoice link. Money goes from your customer to your business account — MomentumDesk never holds it. You can also record bank transfers and other manual payments.",
  },
  {
    q: "What does the AI actually do?",
    a: "Momentum AI drafts: lead summaries and next steps, quote lines from a customer request using your catalogue prices, collections emails, and receivables summaries. It never sends anything and never saves on its own — a person reviews every draft. Every number it uses must come from your real data.",
  },
  {
    q: "Which currencies and markets?",
    a: "Workspaces are multi-currency from day one: quote and invoice in several currencies, report in your base currency, and never see mixed currencies added together. The pilot markets are Nigeria, Ghana, Kenya and South Africa, plus the UK, US and EU.",
  },
  {
    q: "What does it cost?",
    a: "MomentumDesk is in early access, with a pilot in progress. Pricing is not published yet, so there are no plans or trials to compare today — create a workspace to get started, and pricing will be announced before it applies to you.",
  },
];

function PhoneMock() {
  return (
    <figure className="md-phone-wrap">
      <div className="md-phone" aria-hidden="true">
        <div className="md-phone-hero">
          <div className="md-phone-top">
            <span className="md-phone-avatar">A</span>
            <span className="md-phone-greet">
              <strong>Good morning</strong>
              <small>Let&apos;s move some money today</small>
            </span>
            <span className="md-phone-bell">
              <Bell size={16} strokeWidth={1.9} />
            </span>
          </div>
          <div className="md-phone-search">
            <Search size={15} strokeWidth={1.9} />
            <span>Search customers, invoices…</span>
          </div>
          <div className="md-phone-stats">
            <span>
              <small>Collected</small>
              <strong>₦4.82m</strong>
            </span>
            <span>
              <small>Waiting on</small>
              <strong>₦1.36m</strong>
            </span>
          </div>
        </div>
        <div className="md-phone-body">
          <div className="md-phone-tiles">
            {tools.slice(0, 4).map((tool) => (
              <span key={tool.name} className="md-phone-tile">
                <span className="md-phone-tile-icon">
                  <tool.icon size={20} strokeWidth={1.8} />
                </span>
                <small>{tool.name}</small>
              </span>
            ))}
          </div>
          <div className="md-phone-next">
            <small>Your next move</small>
            <strong>Follow up the quote sent on Tuesday</strong>
            <span>One gentle nudge gives it the best chance of landing.</span>
          </div>
          <div className="md-phone-meter">
            <span>
              <small>Momentum</small>
              <strong>78%</strong>
            </span>
            <span className="md-phone-meter-bar">
              <span />
            </span>
          </div>
        </div>
        <div className="md-phone-nav">
          <span className="is-active">
            <House size={17} strokeWidth={1.9} />
            <small>Home</small>
          </span>
          <span>
            <TrendingUp size={17} strokeWidth={1.9} />
            <small>Pipeline</small>
          </span>
          <span className="md-phone-fab">
            <Plus size={20} strokeWidth={2.1} />
          </span>
          <span>
            <ReceiptText size={17} strokeWidth={1.9} />
            <small>Invoices</small>
          </span>
          <span>
            <Sparkles size={17} strokeWidth={1.9} />
            <small>AI</small>
          </span>
        </div>
      </div>
      <figcaption>Illustrative workspace — sample figures, real product shape.</figcaption>
    </figure>
  );
}

export default function MarketingHome() {
  return (
    <main className="md-landing">
      <section className="md-hero">
        <header className="md-hero-header">
          <Logo size={36} wordmark tone="dark" />
          <nav aria-label="Account" className="md-hero-nav">
            <Link href="/sign-in" className="md-button md-button-glass">
              Sign in
            </Link>
            <Link href="/sign-up" className="md-button md-button-white">
              Create your workspace
            </Link>
          </nav>
        </header>

        <div className="md-hero-grid">
          <div className="md-hero-copy">
            <p className="md-eyebrow md-eyebrow-light">AI revenue operations for growing businesses</p>
            <h1>Turn enquiries into revenue.</h1>
            <p className="md-hero-lede">
              MomentumDesk brings your leads, pipeline, quotes, invoices, payments and follow-ups
              together — with AI helping your team move every opportunity from first conversation
              to final payment.
            </p>
            <div className="md-hero-actions">
              <Link href="/sign-up" className="md-button md-button-white md-button-large">
                Create your workspace
                <ArrowRight size={17} strokeWidth={2} aria-hidden="true" />
              </Link>
              <Link href="/sign-in" className="md-button md-button-glass md-button-large">
                Sign in
              </Link>
            </div>
            <p className="md-hero-note">Early access · Pilot in progress</p>
            <ul className="md-journey" aria-label="From lead to collection">
              {journey.map((step, index) => (
                <li key={step}>
                  <span>{step}</span>
                  {index < journey.length - 1 ? (
                    <ArrowRight size={13} strokeWidth={2} aria-hidden="true" />
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
          <PhoneMock />
        </div>
      </section>

      <section className="md-section" aria-labelledby="how-heading">
        <div className="md-section-head">
          <p className="md-eyebrow">How it works</p>
          <h2 id="how-heading">One desk, from first hello to final payment</h2>
          <p>
            The whole revenue chain lives in one workspace, so nothing falls between a spreadsheet,
            a chat thread and someone&apos;s memory.
          </p>
        </div>
        <ol className="md-steps">
          {steps.map((step, index) => (
            <li key={step.title} className="md-step">
              <span className="md-step-number" aria-hidden="true">
                {index + 1}
              </span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="md-section md-section-tint" aria-labelledby="tools-heading">
        <div className="md-section-head">
          <p className="md-eyebrow">Your money tools</p>
          <h2 id="tools-heading">Everything between enquiry and cash</h2>
          <p>Each tool does one job well, and hands over cleanly to the next.</p>
        </div>
        <ul className="md-tools">
          {tools.map((tool) => (
            <li key={tool.name} className="md-tool">
              <span className={tool.deep ? "md-tool-icon is-deep" : "md-tool-icon"}>
                <tool.icon size={24} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <h3>{tool.name}</h3>
              <p>{tool.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="md-section" aria-labelledby="customer-heading">
        <div className="md-split">
          <div className="md-split-copy">
            <p className="md-eyebrow">Your customer&apos;s side</p>
            <h2 id="customer-heading">Documents your customers can act on</h2>
            <p>
              Quotes and invoices arrive as a private link with your branding — clear amounts, a
              PDF to keep, and one obvious next step.
            </p>
            <ul className="md-checks">
              {customerPoints.map((point) => (
                <li key={point}>
                  <span aria-hidden="true">
                    <Check size={14} strokeWidth={2.4} />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <div className="md-doc-mock" aria-hidden="true">
            <div className="md-doc-hero">
              <span className="md-doc-avatar">S</span>
              <span className="md-doc-seller">
                <strong>Your business</strong>
                <small>Invoice INV-1042</small>
              </span>
              <span className="md-doc-status">Awaiting payment</span>
            </div>
            <div className="md-doc-amount">
              <small>Amount due</small>
              <strong>₦850,000.00</strong>
              <span>Due in 7 days</span>
            </div>
            <div className="md-doc-rows">
              <span>
                <small>Installation and setup</small>
                <strong>₦620,000</strong>
              </span>
              <span>
                <small>First-year support</small>
                <strong>₦230,000</strong>
              </span>
            </div>
            <div className="md-doc-actions">
              <span className="md-doc-pay">Pay now</span>
              <span className="md-doc-pdf">
                <Download size={15} strokeWidth={1.9} />
                PDF
              </span>
            </div>
            <p className="md-doc-foot">
              <ShieldCheck size={14} strokeWidth={1.9} />
              Sent with MomentumDesk · Illustrative document
            </p>
          </div>
        </div>
      </section>

      <section className="md-section md-section-navy" aria-labelledby="trust-heading">
        <div className="md-section-head md-section-head-light">
          <p className="md-eyebrow md-eyebrow-light">Trust and control</p>
          <h2 id="trust-heading">Serious about your money</h2>
          <p>Warm on the surface, strict underneath — especially where cash and customer data meet.</p>
        </div>
        <ul className="md-trust">
          {trust.map((item) => (
            <li key={item.title}>
              <span className="md-trust-icon">
                <item.icon size={22} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </li>
          ))}
        </ul>
        <div className="md-ai-note">
          <span className="md-ai-note-icon">
            <Sparkles size={22} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <div>
            <h3>AI that drafts, never decides</h3>
            <p>
              Momentum AI prepares summaries, next steps and follow-up emails from your real
              records. It never sends, never saves, and never invents a number — your team reviews
              and approves everything.
            </p>
          </div>
        </div>
      </section>

      <section className="md-section" aria-labelledby="markets-heading">
        <div className="md-split md-split-reverse">
          <div className="md-split-copy">
            <p className="md-eyebrow">Multi-currency, from day one</p>
            <h2 id="markets-heading">Built for businesses that sell across borders</h2>
            <p>
              Register in one country, report in another currency, and invoice customers in several.
              Prices are set per currency and totals are never mixed — converted figures always show
              their rate and source.
            </p>
            <ul className="md-checks">
              <li>
                <span aria-hidden="true">
                  <Check size={14} strokeWidth={2.4} />
                </span>
                Catalogue prices in each currency you sell in — never auto-converted
              </li>
              <li>
                <span aria-hidden="true">
                  <Check size={14} strokeWidth={2.4} />
                </span>
                Receivables ageing per currency, with honest base-currency reporting
              </li>
              <li>
                <span aria-hidden="true">
                  <Check size={14} strokeWidth={2.4} />
                </span>
                Your own payment provider, matched to the invoice currency
              </li>
            </ul>
          </div>
          <div className="md-markets" aria-label="Pilot markets">
            <p>Pilot markets</p>
            <ul>
              {["Nigeria", "Ghana", "Kenya", "South Africa", "United Kingdom", "United States", "European Union"].map(
                (market) => (
                  <li key={market}>
                    <BadgeCheck size={16} strokeWidth={1.9} aria-hidden="true" />
                    {market}
                  </li>
                ),
              )}
            </ul>
            <p className="md-markets-note">
              <Mail size={15} strokeWidth={1.9} aria-hidden="true" />
              Workspace language, timezone and currencies are yours to set at sign-up.
            </p>
          </div>
        </div>
      </section>

      <section className="md-section md-section-tint" aria-labelledby="faq-heading">
        <div className="md-section-head">
          <p className="md-eyebrow">Questions</p>
          <h2 id="faq-heading">Straight answers</h2>
        </div>
        <div className="md-faqs">
          {faqs.map((faq) => (
            <details key={faq.q} className="md-faq">
              <summary>{faq.q}</summary>
              <p>{faq.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="md-final" aria-labelledby="final-heading">
        <span className="md-final-icon" aria-hidden="true">
          <ClipboardCheck size={26} strokeWidth={1.8} />
        </span>
        <h2 id="final-heading">Give every enquiry a clear path to payment</h2>
        <p>
          Create your workspace, add your first lead, and send your first quote — the desk keeps the
          rest moving.
        </p>
        <div className="md-hero-actions md-final-actions">
          <Link href="/sign-up" className="md-button md-button-white md-button-large">
            Create your workspace
            <ArrowRight size={17} strokeWidth={2} aria-hidden="true" />
          </Link>
          <Link href="/sign-in" className="md-button md-button-glass md-button-large">
            Sign in
          </Link>
        </div>
      </section>

      <footer className="md-footer">
        <Logo size={26} wordmark />
        <p>© {currentYear} MomentumDesk. All rights reserved.</p>
        <p>Early access · Pilot in progress</p>
        <nav aria-label="Legal">
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/sign-in">Sign in</Link>
        </nav>
      </footer>
    </main>
  );
}
