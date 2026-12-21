import { buildWindow, candidates } from "../game/gap";
import type { GapWindow, Line, Song } from "../types";
import { syncFits } from "../game/sync";
import { parseLRC } from "../game/text";
import { findPreview } from "./deezer";
import { loadYT } from "./youtube";

export interface Prepared {
  kind: "yt" | "preview";
  song: Song;
  lines: Line[];
  win: GapWindow;
  previewUrl?: string;
}

const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];

interface LrcResult {
  duration: number;
  plainLyrics?: string;
  syncedLyrics?: string;
}

/**
 * Cherche les paroles et choisit où mettre le trou.
 * Version synchronisée de même durée que la vidéo → mode YouTube ; sinon paroles brutes + extrait Deezer.
 */
export async function prepareRound(song: Song, n: number): Promise<Prepared> {
  const url = `https://lrclib.net/api/search?track_name=${encodeURIComponent(song.title)}&artist_name=${encodeURIComponent(song.artist)}`;
  const r: LrcResult[] = await (await fetch(url)).json();
  const plain = r.find((x) => x.plainLyrics);
  if (!plain) throw new Error("pas de paroles");

  const sy = r
    .filter((x) => x.syncedLyrics && Math.abs(x.duration - song.dur) <= 3 && syncFits(parseLRC(x.syncedLyrics), song.dur))
    .sort((x, y) => Math.abs(x.duration - song.dur) - Math.abs(y.duration - song.dur))[0];
  if (sy && song.yt) {
    const lines = parseLRC(sy.syncedLyrics!);
    // Le trou tombe entre 20 s et 1 min 40 pour des manches courtes ; élargi si la chanson est trop courte en texte
    let idx = candidates(lines, n, { min: 20, max: 100 });
    if (!idx.length) idx = candidates(lines, n, { min: 15, max: 170 });
    if (idx.length) {
      try {
        await loadYT();
        const i = pick(idx);
        return { kind: "yt", song, lines, win: buildWindow(lines, i, n)! };
      } catch {
        /* YouTube indisponible : repli */
      }
    }
  }
  const lines: Line[] = plain.plainLyrics!.split("\n").map((text) => ({ t: -1, text: text.trim() }));
  const idx = candidates(lines, n, { min: 0, max: 1e9 });
  if (!idx.length) throw new Error("pas de trou possible");
  const preview = await findPreview(song.title, song.artist).catch(() => null);
  return { kind: "preview", song, lines, win: buildWindow(lines, pick(idx), n)!, previewUrl: preview?.preview };
}
