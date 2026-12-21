import { describe, expect, it } from "vitest";
import { FLAG_THRESHOLD, clampOffset, isBanned, playableCategories, resolveOffset } from "./sync";
import type { Category } from "../types";

const cat = (ids: string[]): Category => ({
  id: "x",
  name: { fr: "x", en: "x" },
  songs: ids.map((yt) => ({ title: yt, artist: "a", yt, dur: 100 })),
});

describe("sync", () => {
  it("borne et arrondit", () => {
    expect(clampOffset(0.14)).toBe(0.1);
    expect(clampOffset(99)).toBe(10);
    expect(clampOffset(-99)).toBe(-10);
  });
  it("priorité perso > communauté > 0", () => {
    expect(resolveOffset(0.5, { median_offset: 2, votes: 4 })).toBe(0.5);
    expect(resolveOffset(0, { median_offset: 2, votes: 4 })).toBe(0);
    expect(resolveOffset(undefined, { median_offset: 2, votes: 4 })).toBe(2);
    expect(resolveOffset(undefined, { median_offset: 2, votes: 0 })).toBe(0);
    expect(resolveOffset()).toBe(0);
  });
  it("retire au seuil", () => {
    expect(isBanned({ open_flags: FLAG_THRESHOLD - 1 })).toBe(false);
    expect(isBanned({ open_flags: FLAG_THRESHOLD })).toBe(true);
    expect(isBanned(undefined)).toBe(false);
  });
  it("filtre les titres retirés", () => {
    const r = playableCategories([cat(["a", "b", "c"])], (y) => y === "b");
    expect(r[0].songs.map((s) => s.yt)).toEqual(["a", "c"]);
  });
  it("garde l'original si une catégorie se vide", () => {
    const cats = [cat(["a", "b"])];
    expect(playableCategories(cats, (y) => y === "a")).toBe(cats);
  });
});
