import { describe, expect, it } from "vitest";
import { FLAG_THRESHOLD, clampOffset, isBanned, playableCategories, resolveOffset, shiftLines, syncFits } from "./sync";
import type { Category } from "../types";
import { CATEGORIES } from "../data/songs";
import { HOLIDAY_CATS, drawThemes, randomSongs } from "./themes";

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
  it("rejette un LRC plus long que la vidéo", () => {
    expect(syncFits([{ t: 20, text: "a" }, { t: 194, text: "b" }], 182)).toBe(false);
  });
  it("accepte un LRC qui tient dans la vidéo", () => {
    expect(syncFits([{ t: 20, text: "a" }, { t: 180, text: "b" }], 182)).toBe(true);
  });
  it("rejette un LRC vide", () => {
    expect(syncFits([], 182)).toBe(false);
  });
  it("cale les horodatages d'une version vérifiée", () => {
    expect(shiftLines([{ t: 1, text: "a" }, { t: 20, text: "b" }], -1.5).map((l) => l.t)).toEqual([0, 18.5]);
  });
  it("chaque titre à version figée a son décalage et ses lignes vérifiées", () => {
    const pinned = CATEGORIES.flatMap((c) => c.songs).filter((s) => s.lrc);
    expect(pinned.length).toBeGreaterThan(0);
    pinned.forEach((s) => {
      expect(typeof s.off).toBe("number");
      expect(s.ok!.length).toBeGreaterThanOrEqual(8);
    });
  });
  it("propose toujours un thème de Noël en décembre", () => {
    for (const lang of ["fr", "en"] as const)
      for (let k = 0; k < 30; k++) {
        const ids = drawThemes(CATEGORIES, lang, new Date(2026, 11, 24)).map((t) => t.id);
        expect(ids.some((id) => HOLIDAY_CATS.includes(id.slice(2)))).toBe(true);
      }
  });
  it("ne propose que des chansons françaises en français", () => {
    const french = new Set(CATEGORIES.filter((c) => ["var", "rap", "noel"].includes(c.id)).flatMap((c) => c.songs.map((s) => s.yt)));
    for (const month of [5, 11])
      for (let k = 0; k < 100; k++) {
        const themes = drawThemes(CATEGORIES, "fr", new Date(2026, month, 10));
        expect(themes).toHaveLength(5);
        const songs = [...themes.flatMap((t) => t.songs), ...randomSongs(CATEGORIES, "fr", new Set())];
        expect(songs.filter((s) => !french.has(s.yt))).toEqual([]);
      }
  });
});
