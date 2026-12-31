import Link from "next/link";
import { Building2, ChevronDown, Settings, Users } from "lucide-react";
import { UserAvatar } from "./user-avatar";
import type { Workspace } from "@/lib/auth/session";
import { NavLinks } from "./nav-links";
import { SignOutButton } from "./sign-out-button";
import { PaletteTrigger } from "./command-palette";
import { Logo } from "../../_components/logo";

const roleLabel = (role: string) => role.charAt(0).toUpperCase() + role.slice(1);

export function Sidebar({ workspace, badges = {} }: { workspace: Workspace; badges?: Record<string, number> }) {
  const { organization, user, role } = workspace;
  return (
    <aside className="sidebar">
      <Link className="brand" href="/" aria-label="MomentumDesk home">
        <Logo size={30} wordmark tone="dark" />
      </Link>
      <div className="workspace-switcher">
        <span className="workspace-avatar" aria-hidden><Building2 size={17} strokeWidth={1.9} /></span>
        <span>
          <strong>{organization.name}</strong>
          <small>
            {organization.baseCurrency} base · {roleLabel(role)}
          </small>
        </span>
        <ChevronDown aria-hidden size={16} strokeWidth={1.8} />
      </div>
      <PaletteTrigger className="sidebar-search palette-trigger" label="Search…" />
      <NavLinks badges={badges} />
      <div className="sidebar-spacer" />
      <Link className="settings" href="/app/team">
        <Users aria-hidden size={18} strokeWidth={1.8} /> <span>Team</span>
      </Link>
      <Link className="settings settings-secondary" href="/app/settings">
        <Settings aria-hidden size={18} strokeWidth={1.8} /> <span>Settings</span>
      </Link>
      <div className="profile">
        <Link className="profile-link" href="/app/profile" title="Your profile">
          <UserAvatar image={user.image} />
          <span>
            <strong>{user.name}</strong>
            <small>{user.email}</small>
          </span>
        </Link>
        <SignOutButton />
      </div>
    </aside>
  );
}
