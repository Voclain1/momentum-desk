import { describe, expect, it } from "vitest";
import { supportConfig } from "./support";

describe("supportConfig", () => {
  it("returns nulls when nothing is configured (no invented contact)", () => {
    expect(supportConfig({})).toEqual({ email: null, hours: null, responsePromise: null });
  });

  it("accepts a configured email, hours and response promise", () => {
    expect(
      supportConfig({
        NEXT_PUBLIC_SUPPORT_EMAIL: " support@example.com ",
        NEXT_PUBLIC_SUPPORT_HOURS: "Mon–Fri",
        NEXT_PUBLIC_SUPPORT_RESPONSE: "Replies within one working day",
      }),
    ).toEqual({
      email: "support@example.com",
      hours: "Mon–Fri",
      responsePromise: "Replies within one working day",
    });
  });

  it("rejects a malformed email instead of rendering a dead link", () => {
    expect(supportConfig({ NEXT_PUBLIC_SUPPORT_EMAIL: "not-an-email" }).email).toBeNull();
  });
});
