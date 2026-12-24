import { buildWindow, candidates } from "../game/gap";
import type { GapWindow, Line, Song } from "../types";
import { shiftLines, syncFits } from "../game/sync";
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

/** La version LRCLIB vérifiée pour ce titre, calée sur sa vidéo. */
async function verified(song: Song): Promise<Line[] | null> {
  try {
    const x: LrcResult = await (await fetch(`https://lrclib.net/api/get/${song.lrc}`)).json();
    return x.syncedLyrics ? shiftLines(parseLRC(x.syncedLyrics), song.off ?? 0) : null;
  } catch {
    return null;
  }
}

/** Meilleure version synchronisée d'après la durée, pour les titres sans version figée. */
function closest(r: LrcResult[], dur: number): Line[] | null {
  const sy = r
    .filter((x) => x.syncedLyrics && Math.abs(x.duration - dur) <= 3 && syncFits(parseLRC(x.syncedLyrics), dur))
    .sort((x, y) => Math.abs(x.duration - dur) - Math.abs(y.duration - dur))[0];
  return sy ? parseLRC(sy.syncedLyrics!) : null;
}

/**
 * Cherche les paroles et choisit où mettre le trou.
 * Synchro cohérente avec la vidéo → mode YouTube ; sinon paroles brutes + extrait Deezer.
 */
export async function prepareRound(song: Song, n: number): Promise<Prepared> {
  const url = `https://lrclib.net/api/search?track_name=${encodeURIComponent(song.title)}&artist_name=${encodeURIComponent(song.artist)}`;
  const r: LrcResult[] = await (await fetch(url)).json();
  const plain = r.find((x) => x.plainLyrics);
  if (!plain) throw new Error("pas de paroles");

  // Un titre à version figée n'utilise jamais une autre synchro : au pire, repli sur l'extrait Deezer
  const synced = song.lrc ? await verified(song) : closest(r, song.dur);
  if (synced && song.yt) {
    const usable = (min: number, max: number) =>
      candidates(synced, n, { min, max }).filter((i) => !song.ok || song.ok.includes(i));
    // Le trou tombe entre 20 s et 1 min 40 pour des manches courtes ; élargi si la chanson est trop courte en texte
    let idx = usable(20, 100);
    if (!idx.length) idx = usable(15, 170);
    if (!idx.length && song.ok) idx = usable(0, song.dur); // peu de lignes vérifiées : on prend où elles sont
    if (idx.length) {
      try {
        await loadYT();
        const i = pick(idx);
        return { kind: "yt", song, lines: synced, win: buildWindow(synced, i, n)! };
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
