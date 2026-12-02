import { describe, expect, it } from "vitest";
import { isBarrierOwner } from "./barrierAccess.js";

describe("barrierAccess", () => {
  it("allows a.loginov150 as owner", () => {
    expect(isBarrierOwner({ username: "a.loginov150" })).toBe(true);
    expect(isBarrierOwner({ username: "A.Loginov150" })).toBe(true);
  });

  it("denies others", () => {
    expect(isBarrierOwner({ username: "guest" })).toBe(false);
    expect(isBarrierOwner(null)).toBe(false);
  });
});
