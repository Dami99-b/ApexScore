import { beforeEach, describe, expect, it, vi } from "vitest";
import { guestStore } from "./guest";
import { makeApplicant } from "@/test/applicant";

describe("guestStore", () => {
  beforeEach(() => localStorage.clear());

  it("remembers the demo until it is ended, then removes everything", () => {
    guestStore.start();
    guestStore.saveProfile({ first_name: "Ada" });
    guestStore.addToHistory(makeApplicant());
    expect(guestStore.isActive()).toBe(true);
    expect(guestStore.getProfile()).toMatchObject({ first_name: "Ada", last_name: null });

    guestStore.end();
    expect(guestStore.isActive()).toBe(false);
    expect(localStorage).toHaveLength(0);
  });

  it("keeps the 50 newest searches", () => {
    for (let i = 0; i < 60; i++) guestStore.addToHistory(makeApplicant(`user${i}@gmail.com`));
    const history = guestStore.getHistory();
    expect(history).toHaveLength(50);
    expect(history[0].applicant_email).toBe("user59@gmail.com");
    expect(new Set(history.map((item) => item.id)).size).toBe(50);

    guestStore.removeFromHistory(history[0].id);
    expect(guestStore.getHistory()[0].applicant_email).toBe("user58@gmail.com");
  });

  it("survives broken or blocked storage", () => {
    localStorage.setItem("apexscore_guest_history", "{not json");
    expect(guestStore.getHistory()).toEqual([]);

    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    expect(() => guestStore.addToHistory(makeApplicant())).not.toThrow();
    setItem.mockRestore();
    warn.mockRestore();
  });
});
