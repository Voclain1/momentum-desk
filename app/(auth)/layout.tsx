import Link from "next/link";
import { Logo } from "../_components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col bg-[#0b1f4b] px-4 py-8 text-[#dce6ff]">
      <Link href="/" aria-label="MomentumDesk home" className="mx-auto">
        <Logo size={38} wordmark tone="dark" />
      </Link>
      <div className="mx-auto mt-10 w-full max-w-md rounded-xl bg-white p-6 text-[#16213d] shadow-xl sm:p-8">
        {children}
      </div>
    </main>
  );
}
