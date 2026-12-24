import { describe, expect, it } from "vitest";
import { buildWindow, candidates, chorusSet } from "./gap";
import { PALIERS, finalist, gainAfter, wordsForPalier, wordsForValue } from "./rules";
import { compareWords, isCorrect, norm, parseLRC, tokenize } from "./text";

const L = (xs: string[]) => xs.map((text, i) => ({ t: i * 5, text }));

describe("text", () => {
  it("normalise accents et ponctuation", () => expect(norm("Éléphant, d'Or!")).toBe("elephantdor"));
  it("parse le LRC", () => expect(parseLRC("[01:02.50] Hello\n[x] no")).toEqual([{ t: 62.5, text: "Hello" }]));
  it("sépare la ponctuation", () => expect(tokenize("« Salut, toi!")).toEqual([
      { lead: "«", core: "Salut", trail: "," },
      { lead: "", core: "toi", trail: "!" },
    ]));
  it("marque les backs entre parenthèses", () => {
    expect(tokenize("je t'aime (oh oh) encore").map((t) => !!t.back)).toEqual([false, false, true, true, false]);
    expect(tokenize("hey ( yeah ) ok").map((t) => !!t.back)).toEqual([false, true, false]);
  });
  it("compare mot à mot", () => {
    expect(compareWords("la vie", ["la", "vie"])).toEqual([true, true]);
    expect(compareWords("la mort", ["la", "vie"])).toEqual([true, false]);
    expect(isCorrect("lavie", ["la", "vie"])).toBe(true);
  });
});

describe("gap", () => {
  const lines = L(["premier vers ici", "on danse toute la nuit", "encore une ligne ensemble", "fin du morceau"]);
  it("masque n mots sur une ligne", () => {
    const w = buildWindow(lines, 1, 3)!;
    expect(w.target).toEqual(["on", "danse", "toute"]);
    expect(w.end).toBe(1);
  });
  it("déborde sur la ligne suivante", () => {
    const w = buildWindow(lines, 1, 7)!;
    expect(w.target).toHaveLength(7);
    expect(w.end).toBe(2);
  });
  it("refuse sans ligne suivante ou avec une ligne vide", () => {
    expect(buildWindow(lines, 3, 3)).toBeNull();
    expect(buildWindow(L(["un deux trois quatre", "", "cinq six sept huit"]), 0, 6)).toBeNull();
  });
  it("ignore les backs et les toutes premières lignes", () => {
    const ls = L(["a", "b", "c", "d", "je (oh oh) t'aime tellement fort", "suite de la chanson"]);
    expect(buildWindow(ls, 4, 3)!.target).toEqual(["je", "t'aime", "tellement"]);
    expect(candidates(ls, 3, { min: 0, max: 100 }).every((i) => i >= 4)).toBe(true);
    expect(candidates(ls, 3, { min: 0, max: 100 })).toContain(4);
  });
  it("détecte le refrain", () => expect(chorusSet(L(["a b c d", "a b c d", "x"])).has("abcd")).toBe(true));
  it("liste des candidats dans l'intervalle", () =>
    expect(candidates(L(["un deux trois", "a", "b", "c", ...lines.map((l) => l.text)]), 2, { min: 0, max: 100 }).length).toBeGreaterThan(0));
});

describe("rules", () => {
  it("mots par valeur", () => {
    for (let i = 0; i < 30; i++) {
      expect(wordsForValue(10)).toBe(2);
      expect([2, 3]).toContain(wordsForValue(20));
      expect(wordsForValue(30)).toBe(3);
      expect(wordsForValue(40)).toBe(4);
      expect(wordsForValue(50)).toBe(5);
    }
  });
  it("mots par palier", () => {
    for (let p = 0; p < PALIERS.length; p++) {
      const n = wordsForPalier(p);
      expect(n).toBeGreaterThanOrEqual(PALIERS[p].words[0]);
      expect(n).toBeLessThanOrEqual(PALIERS[p].words[1]);
    }
  });
  it("gains conservés", () => {
    expect(gainAfter(0)).toBe(0);
    expect(gainAfter(3)).toBe(5000);
    expect(gainAfter(5)).toBe(20000);
  });
  it("le Maestro garde l'égalité", () => {
    expect(finalist([30, 20])).toBe(0);
    expect(finalist([20, 20])).toBe(1);
    expect(finalist([10])).toBe(0);
  });
});

import { initial, reducer } from "./machine";
import type { Theme } from "../types";

describe("machine", () => {
  const song = (yt: string) => ({ title: yt, artist: "a", yt, dur: 100 });
  const themes: Theme[] = [0, 1, 2, 3, 4].map((k) => ({ id: "t" + k, label: "T" + k, songs: [song("a" + k), song("b" + k)] }));
  it("déroule une manche complète à deux joueurs", () => {
    let s = reducer(initial, { type: "START", players: ["A", "B"], themes });
    s = reducer(s, { type: "INTRO_DONE" });
    for (let k = 4; k >= 0; k--) {
      s = reducer(s, { type: "PICK_THEME", idx: k, choices: themes[k].songs });
      s = reducer(s, { type: "PICK_SONG", song: themes[k].songs[0] });
      s = reducer(s, { type: "ROUND_DONE", good: true });
    }
    expect(s.stage).toBe("final");
    expect(s.scores[0] + s.scores[1]).toBe(150);
    expect(s.used).toHaveLength(5);
  });
  it("un thème déjà joué est refusé", () => {
    let s = reducer(initial, { type: "START", players: ["A"], themes });
    s = reducer(s, { type: "INTRO_DONE" });
    s = reducer(s, { type: "PICK_THEME", idx: 0, choices: [] });
    s = reducer(s, { type: "PICK_SONG", song: song("x") });
    s = reducer(s, { type: "ROUND_DONE", good: false });
    expect(reducer(s, { type: "PICK_THEME", idx: 0, choices: [] }).stage).toBe("board");
    expect(s.scores[0]).toBe(0);
  });
});
