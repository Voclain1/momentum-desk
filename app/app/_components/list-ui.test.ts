import { describe, expect, it } from "vitest";
import { avatarTone, initials } from "./list-ui";

describe("initials", () => {
  it("takes up to two word initials, uppercased", () => {
    expect(initials("Chiamaka's Salon")).toBe("CS");
    expect(initials("eze stores ltd")).toBe("ES");
    expect(initials("Ada")).toBe("A");
  });

  it("falls back for blank names", () => {
    expect(initials("   ")).toBe("?");
  });
});

describe("avatarTone", () => {
  it("is stable per name and only sand, mint or blue", () => {
    for (const name of ["Adeyemi Hotels", "Eze Stores", "Ada Okafor", ""]) {
      expect(["sand", "mint", "blue"]).toContain(avatarTone(name));
      expect(avatarTone(name)).toBe(avatarTone(name));
    }
  });
});
