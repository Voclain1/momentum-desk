# Legal & support placeholders — inventory and decisions needed

P0 trust pack, 26 Dec 2026. The terms/privacy pages stay marked
"Draft for legal review" and no bracketed placeholder is filled in
code until Voclain decides the items below (and, for liability /
governing law, a lawyer reviews). This file is the exact inventory so
nothing is missed.

## Known facts we can fill from (no invention)

- Legal entity: **Nexagen Platforms Ltd**
- Operates from: **Lagos, Nigeria** (operating location; registered
  address disclosure is a decision below — do not publish a home
  address by default)
- Product / domain: **MomentumDesk, momentumdesk.app**
- Email sending: **Resend, Ireland (EU) region**, verified sending
  domain momentumdesk.app
- Hosting: **Contabo Cloud VPS**, co-hosted with SchoolKit/BetGenius
  for the pilot (server location to confirm from Contabo panel before
  publishing a location)
- AI: currently **off in production** (`AI_PROVIDER` unset); Anthropic
  or OpenAI only if/when enabled per workspace

## Exact placeholders in code today

### `app/(legal)/terms/page.tsx`
| Placeholder | Proposed value / decision |
|---|---|
| `[LEGAL ENTITY NAME]` | Nexagen Platforms Ltd ✅ known |
| `[GOVERNING LAW AND COURTS: e.g. the laws of COUNTRY, courts of CITY]` | **Decision:** Nigeria / Lagos courts is the natural default; lawyer to confirm for NG/GH/KE/ZA + UK/US/EU pilot users |
| `[FREE OF CHARGE / AT THE AGREED PRICE]` | **Decision:** pilot terms (free pilot? duration? what happens after) |
| `[SUPPORT CONTACT AND HOURS]` | **Decision:** support email + hours + response promise (below) |
| `[LIMITATION OF LIABILITY, WARRANTIES AND INDEMNITIES: …]` | **Decision + lawyer:** liability cap (e.g. fees paid / fixed cap), warranty disclaimer, indemnities. Do not draft this without review |

### `app/(legal)/privacy/page.tsx`
| Placeholder | Proposed value / decision |
|---|---|
| `[LEGAL ENTITY NAME]` | Nexagen Platforms Ltd ✅ known |
| `[REGISTERED ADDRESS]`, `[COUNTRY]` | **Decision:** publish registered address, Lagos operating address only, or country only? Privacy law may require a contact address; never publish a home address without explicit approval |
| `[PRIVACY CONTACT EMAIL]` (×2) | **Decision:** dedicated privacy@momentumdesk.app vs same as support |
| `[HOSTING PROVIDER]`, `[HOSTING LOCATION]` | Contabo ✅ provider known; **confirm VPS region** in Contabo panel before publishing location |
| `[Anthropic / OpenAI, as configured]`, `[LINK TO PROVIDER TERMS]` | Fill when AI is enabled; while AI is off, state AI is not currently used |
| `[BACKUP RETENTION, e.g. 14 days]` | **Decision:** retention that matches the real backup setup once proven (P0 backup proof) — publish only what is actually kept |
| `[DATA PROTECTION AUTHORITY …]` | List NDPC (Nigeria) as primary; others only for markets actually served |

### Elsewhere
| Location | Placeholder |
|---|---|
| `docs/runbooks.md` | `[SUPPORT EMAIL]`, `[one working day]` response promise |
| `docs/deploy-cohost.md` | checklist item for support email + hours and legal placeholders |
| Landing / app | No support contact shown today. P0 adds env-driven support surface (`NEXT_PUBLIC_SUPPORT_EMAIL`, `NEXT_PUBLIC_SUPPORT_HOURS`, `NEXT_PUBLIC_SUPPORT_RESPONSE`); nothing renders publicly until the email is set |

## Decisions Voclain must make

1. **Support email** — e.g. support@momentumdesk.app (needs mailbox/
   forwarding set up; Resend is sending-only here, receiving is off)
2. **Privacy email** — separate privacy@ or same inbox
3. **Support hours + response promise** — e.g. Mon–Fri, reply within
   one working day (only promise what will be kept)
4. **Governing law / courts** — Nigeria/Lagos default?
5. **Liability cap + warranty/indemnity** — lawyer-drafted
6. **Address disclosure** — registered address vs Lagos, Nigeria only
7. **Backup retention** — after backup proof, match reality
8. **Pilot price terms** — free pilot wording and duration
9. **Lawyer review vs signed pilot agreement** — which route closes
   the draft banner before pilot customer data
10. **Contabo VPS region** — confirm for hosting-location line

## Support surface (this PR)

- `lib/support.ts` — env-driven config, validates email, no defaults
  invented
- Landing footer — Support mailto appears only when configured
- Settings → Support panel — configured contact/hours/response, or an
  honest "being finalised" note until then
- To go live: set the three `NEXT_PUBLIC_SUPPORT_*` vars in
  `deploy/.env` (build-time for Next public vars — set before image
  build or accept footer/panel update on next deploy) and ensure the
  mailbox actually receives mail
