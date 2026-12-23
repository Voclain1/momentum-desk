import type { Metadata } from "next";
import Link from "next/link";
import { requireWorkspace } from "@/lib/auth/session";
import { UserAvatar } from "../_components/user-avatar";
import { SignOutButton } from "../_components/sign-out-button";
import { ProfileForm } from "./profile-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Your profile — MomentumDesk" };

const roleLabel = (role: string) => role.charAt(0).toUpperCase() + role.slice(1);

export default async function ProfilePage() {
  const { user, organization, role } = await requireWorkspace();
  return (
    <>
      <header className="topbar">
        <div>
          <h1>Your profile</h1>
          <p className="page-sub">Your name, sign-in email and workspace role</p>
        </div>
      </header>
      <section className="panel settings-panel profile-panel" aria-label="Profile">
        <div className="profile-head">
          <UserAvatar image={user.image} size="lg" />
          <div className="profile-head-text">
            <strong title={user.name}>{user.name}</strong>
            <small title={user.email}>{user.email}</small>
            <small>
              {roleLabel(role)} · {organization.name}
            </small>
          </div>
        </div>
        <ProfileForm initialName={user.name} />
        <div className="profile-actions">
          <Link className="md-button" href="/app/settings">
            Workspace settings
          </Link>
          <Link className="md-button" href="/app/team">
            Team
          </Link>
          <SignOutButton />
        </div>
        <p className="record-meta">
          Your sign-in email cannot be changed here yet. Sign-in links are sent to {user.email}.
        </p>
      </section>
    </>
  );
}
