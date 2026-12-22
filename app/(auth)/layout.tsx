import Link from "next/link";
import { Logo } from "../_components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="md-auth">
      <Link href="/" aria-label="MomentumDesk home">
        <Logo size={38} wordmark tone="dark" />
      </Link>
      <div className="md-auth-card">{children}</div>
      <p className="md-auth-note">Early access · Pilot in progress</p>
    </main>
  );
}
