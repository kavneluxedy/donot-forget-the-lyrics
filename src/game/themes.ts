import type { Category, Lang, Song, Theme } from "../types";

const shuffle = <T,>(a: T[]): T[] => {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
};

/** En français, uniquement des chansons françaises : ne pas y ajouter de catégorie internationale. */
export const CATS_BY_LANG: Record<Lang, string[]> = {
  fr: ["var", "rap", "noel"],
  en: ["pop", "rock", "hip", "e80", "xmas"],
};

/** Catégories de saison : en décembre, l'une d'elles est toujours sur le plateau. */
export const HOLIDAY_CATS = ["noel", "xmas"];

/** Tire 5 thèmes : des catégories entières et des artistes (au moins 2 titres chacun). */
export function drawThemes(all: Category[], lang: Lang, now = new Date()): Theme[] {
  const cats = CATS_BY_LANG[lang].map((id) => all.find((c) => c.id === id)!);
  const pool = cats.flatMap((c) => c.songs);
  const catThemes: Theme[] = cats.map((c) => ({ id: "c:" + c.id, label: c.name[lang], songs: c.songs }));
  const byArtist = new Map<string, Song[]>();
  pool.forEach((s) => byArtist.set(s.artist, [...(byArtist.get(s.artist) ?? []), s]));
  const artistThemes: Theme[] = [...byArtist.entries()]
    .filter(([, s]) => s.length >= 2)
    .map(([a, s]) => ({ id: "a:" + a, label: a, songs: s }));
  // 2 catégories + 3 artistes : variété sans que les thèmes se recouvrent trop
  const drawn = shuffle(catThemes);
  if (now.getMonth() === 11) {
    const xmas = drawn.find((t) => HOLIDAY_CATS.includes(t.id.slice(2)));
    if (xmas) drawn.unshift(...drawn.splice(drawn.indexOf(xmas), 1));
  }
  return [...drawn.slice(0, 2), ...shuffle(artistThemes).slice(0, 3)];
}

export function twoSongs(songs: Song[], used: Set<string>): Song[] {
  let pool = songs.filter((s) => !used.has(s.yt));
  if (pool.length < 2) pool = songs;
  return shuffle(pool).slice(0, 2);
}

export const randomSongs = (all: Category[], lang: Lang, used: Set<string>): Song[] =>
  twoSongs(
    CATS_BY_LANG[lang].flatMap((id) => all.find((c) => c.id === id)!.songs),
    used,
  );
