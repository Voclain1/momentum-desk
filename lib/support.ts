/**
 * Support contact configuration (P0 trust pack).
 *
 * Values come from the environment so no support address is hard-coded
 * before Voclain chooses one. Until NEXT_PUBLIC_SUPPORT_EMAIL is set,
 * public surfaces show no support link at all (never a dead/fake one)
 * and the in-app settings panel says support contact is being
 * finalised. See docs/legal-support-decisions.md for the decisions
 * needed to fill these in.
 */
export interface SupportConfig {
  email: string | null;
  hours: string | null;
  responsePromise: string | null;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function supportConfig(env: Record<string, string | undefined> = process.env): SupportConfig {
  const email = env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || null;
  return {
    email: email && EMAIL.test(email) ? email : null,
    hours: env.NEXT_PUBLIC_SUPPORT_HOURS?.trim() || null,
    responsePromise: env.NEXT_PUBLIC_SUPPORT_RESPONSE?.trim() || null,
  };
}
