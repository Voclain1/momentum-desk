import type { Metadata } from "next";
import Link from "next/link";
import { listTeam } from "@/lib/auth/team";
import { todayIn } from "@/lib/dates";
import { leadName, SOURCE_LABELS } from "@/lib/leads/labels";
import { LEAD_SOURCES, type LeadSource } from "@/lib/leads/schema";
import { LEAD_SORTS, type LeadQuery, listLeads, listStages } from "@/lib/leads/service";
import { tenantData } from "@/lib/tenant";
import { requireTenant } from "@/lib/tenant/server";
import { SearchX, UserPlus } from "lucide-react";
import { ChipFilters, EmptyState, RowAvatar } from "../_components/list-ui";
import { NoAccess } from "../_components/no-access";
import { formatValue } from "./page-data";

export const metadata: Metadata = { title: "Leads — MomentumDesk" };

const one = (value: string | string[] | undefined) => (typeof value === "string" && value ? value : undefined);
const oneOf = <T extends string>(value: string | undefined, allowed: readonly T[]) =>
  allowed.includes(value as T) ? (value as T) : undefined;

export default async function LeadsPage({ searchParams }: PageProps<"/app/leads">) {
  const tenant = await requireTenant("workspace:read");
  if (!tenant.can("sales:read")) return <NoAccess title="Leads" />;
  const { organization, user } = tenant;

  const params = await searchParams;
  const query: LeadQuery = {
    q: one(params.q),
    stageId: one(params.stage),
    owner: one(params.owner),
    source: oneOf(one(params.source), LEAD_SOURCES) as LeadSource | undefined,
    followUp: oneOf(one(params.followUp), ["overdue", "today", "week"] as const),
    status: oneOf(one(params.status), ["open", "won", "lost", "all"] as const) ?? "open",
    archived: one(params.archived) === "1",
    sort: oneOf(one(params.sort), LEAD_SORTS) ?? "recent",
    page: Number(one(params.page) ?? 1),
  };
  const today = todayIn(organization.timezone);
  const [{ items, total, page, pageCount }, stages, team] = await Promise.all([
    listLeads(tenantData, { organizationId: organization.id, userId: user.id }, query, today),
    listStages(tenantData, organization.id),
    listTeam(organization.id),
  ]);
  const date = new Intl.DateTimeFormat(organization.locale, { dateStyle: "medium", timeZone: "UTC" });

  const href = (changes: Record<string, string | number | undefined>) => {
    const merged: Record<string, string | number | undefined> = {
      q: query.q, stage: query.stageId, owner: query.owner, source: query.source, followUp: query.followUp,
      status: query.status === "open" ? undefined : query.status, archived: query.archived ? "1" : undefined,
      sort: query.sort === "recent" ? undefined : query.sort, page: page === 1 ? undefined : page, ...changes,
    };
    const search = new URLSearchParams(
      Object.entries(merged)
        .filter(([, value]) => value !== undefined && value !== "")
        .map(([key, value]) => [key, String(value)]),
    ).toString();
    return search ? `/app/leads?${search}` : "/app/leads";
  };

  return (
    <>
      <header className="topbar">
        <div>
          <h1>{query.archived ? "Archived leads" : "Leads"}</h1>
          <p className="page-sub">{total} {total === 1 ? "lead" : "leads"}</p>
        </div>
        <div className="header-actions">
          <Link href="/app/pipeline" className="icon-button text-button link-as-button">Board</Link>
          {tenant.can("data:export") ? (
            <>
              {/* A file download, not a page: a plain link. */}
              <a href="/app/leads/export" className="icon-button text-button link-as-button" download>Export</a>
              {tenant.can("sales:write") ? (
                <Link href="/app/import?type=leads" className="icon-button text-button link-as-button">Import</Link>
              ) : null}
            </>
          ) : null}
          {tenant.can("sales:write") ? (
            <Link href="/app/leads/new" className="new-button link-as-button">
              <span aria-hidden>＋</span> New lead
            </Link>
          ) : null}
        </div>
      </header>

      <form className="list-filters" role="search" action="/app/leads">
        <input type="search" name="q" defaultValue={query.q} placeholder="Search name, company, email, need or tag" aria-label="Search leads" />
        <ChipFilters
          name="status"
          value={query.status ?? "open"}
          label="Status"
          options={[
            { value: "open", label: "Open" },
            { value: "won", label: "Won" },
            { value: "lost", label: "Lost" },
            { value: "all", label: "All" },
          ]}
        />
        <select name="stage" defaultValue={query.stageId ?? ""} aria-label="Stage">
          <option value="">Any stage</option>
          {stages.map((stage) => <option key={stage.id} value={stage.id}>{stage.name}</option>)}
        </select>
        <select name="owner" defaultValue={query.owner ?? ""} aria-label="Owner">
          <option value="">Anyone</option>
          <option value="me">Me</option>
          <option value="unassigned">Unassigned</option>
          {team.filter((m) => m.userId !== user.id).map((m) => <option key={m.userId} value={m.userId}>{m.name}</option>)}
        </select>
        <select name="followUp" defaultValue={query.followUp ?? ""} aria-label="Follow-up">
          <option value="">Any follow-up</option>
          <option value="overdue">Overdue</option>
          <option value="today">Due today</option>
          <option value="week">Next 7 days</option>
        </select>
        <select name="source" defaultValue={query.source ?? ""} aria-label="Source">
          <option value="">Any source</option>
          {LEAD_SOURCES.map((source) => <option key={source} value={source}>{SOURCE_LABELS[source]}</option>)}
        </select>
        <select name="sort" defaultValue={query.sort} aria-label="Sort">
          <option value="recent">Recently updated</option>
          <option value="followup">Follow-up date</option>
          <option value="created">Newest first</option>
        </select>
        {query.archived ? <input type="hidden" name="archived" value="1" /> : null}
        <button type="submit" className="new-button">Filter</button>
        <Link href={href({ archived: query.archived ? undefined : "1", page: undefined })} className="link-button">
          {query.archived ? "Show active" : "Show archived"}
        </Link>
      </form>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h3>{total === 1 ? "1 lead" : `${total} leads`}</h3>
            <p>Follow-up dates in {organization.timezone.replaceAll("_", " ")}</p>
          </div>
        </div>
        {items.length === 0 ? (
          query.q || query.stageId || query.owner || query.source || query.followUp || query.status !== "open" ? (
            <EmptyState icon={SearchX} title="No leads match these filters." hint="Try a different search, or clear the filters to see every lead." action={{ href: "/app/leads", label: "Clear filters" }} />
          ) : (
            <EmptyState icon={UserPlus} title="No leads match these filters." hint={query.archived ? "Archived leads will rest here, out of the way." : "Add your first lead and follow up before they go cold."} action={!query.archived && tenant.can("sales:write") ? { href: "/app/leads/new", label: "Add your first lead" } : undefined} />
          )
        ) : (
          <table className="team-table card-table">
            <thead>
              <tr>
                <th>Lead</th>
                <th>Stage</th>
                <th className="num">Value</th>
                <th>Owner</th>
                <th>Follow-up</th>
              </tr>
            </thead>
            <tbody>
              {items.map((lead) => {
                const followUp = lead.nextFollowUpOn?.toISOString().slice(0, 10);
                const overdue = Boolean(followUp && followUp < today && lead.stage.kind === "open");
                return (
                  <tr key={lead.id}>
                    <td className="cell-main">
                      <RowAvatar name={leadName(lead)} />
                      <span className="cell-copy">
                        <Link href={`/app/leads/${lead.id}`} className="row-link"><strong title={leadName(lead)}>{leadName(lead)}</strong></Link>
                        <small title={[lead.source ? SOURCE_LABELS[lead.source as LeadSource] : null, lead.email, lead.nextFollowUpOn ? `follow up ${date.format(lead.nextFollowUpOn)}` : null].filter(Boolean).join(" · ")}>{[lead.source ? SOURCE_LABELS[lead.source as LeadSource] : null, lead.email, lead.nextFollowUpOn ? `follow up ${date.format(lead.nextFollowUpOn)}` : null].filter(Boolean).join(" · ")}</small>
                      </span>
                    </td>
                    <td className="cell-status" data-label="Stage"><span className={`pill stage-${lead.stage.kind}`}>{lead.stage.name}</span></td>
                    <td className="num cell-amount" data-label="Value">{formatValue(lead, organization.locale) ?? "—"}</td>
                    <td className="cell-extra" data-label="Owner">{lead.owner?.name ?? (lead.ownerUserId ? "Former member" : "Unassigned")}</td>
                    <td data-label="Follow-up" className={overdue ? "cell-extra overdue" : "cell-extra"}>
                      {lead.nextFollowUpOn ? date.format(lead.nextFollowUpOn) : "—"}
                      {overdue ? <small>Overdue</small> : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {pageCount > 1 ? (
          <nav className="pager" aria-label="Pages">
            {page > 1 ? <Link href={href({ page: page - 1 })}>← Previous</Link> : <span />}
            <span>Page {page} of {pageCount}</span>
            {page < pageCount ? <Link href={href({ page: page + 1 })}>Next →</Link> : <span />}
          </nav>
        ) : null}
      </section>
    </>
  );
}
