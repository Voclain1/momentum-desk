import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { hasWorkspace, requireUser } from "@/lib/auth/session";
import { settingsOptions } from "@/lib/organizations/options";
import { OnboardingForm } from "./onboarding-form";

export const metadata: Metadata = { title: "Set up your workspace — MomentumDesk" };

export default async function OnboardingPage() {
  const { user } = await requireUser();
  if (await hasWorkspace(user.id)) {
    redirect("/app");
  }

  return (
    <main className="min-h-screen bg-[#fbfcff] px-4 py-10 text-[#16213d]">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#2456e6] font-extrabold text-white">
            M
          </span>
          MomentumDesk
        </Link>
        <h1 className="mt-10 text-3xl font-bold tracking-tight">Set up your workspace</h1>
        <p className="mt-2 text-sm text-[#68738f]">
          These settings are independent: a business can be registered in one country, report in
          another currency and invoice customers in several. You can change them later.
        </p>
        <div className="mt-8 rounded-xl border border-[#e3e9f7] bg-white p-6 shadow-sm sm:p-8">
          <OnboardingForm {...settingsOptions()} />
        </div>
      </div>
    </main>
  );
}
