import { clampOffset, isBanned, resolveOffset, type SyncEntry } from "../game/sync";
import type { Song } from "../types";

const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const communityEnabled = !!(URL_ && KEY);

const ls = {
  get(k: string): string | null {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k: string, v: string) {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* ignore */
    }
  },
};
const readJSON = <T,>(k: string, d: T): T => {
  try {
    return JSON.parse(ls.get(k) ?? "") as T;
  } catch {
    return d;
  }
};

function voterId(): string {
  let v = ls.get("dtl_voter");
  if (!v) {
    v = crypto.randomUUID();
    ls.set("dtl_voter", v);
  }
  return v;
}

const headers = () => ({ apikey: KEY!, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" });
const rpc = (fn: string, body: object) =>
  fetch(`${URL_}/rest/v1/rpc/${fn}`, { method: "POST", headers: headers(), body: JSON.stringify(body) });

// --- Données communautaires (une requête au démarrage) ---
let map = new Map<string, SyncEntry>();
const subs = new Set<() => void>();
export const communityStore = {
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  get: () => map,
};

export async function loadCommunity(): Promise<void> {
  if (!communityEnabled) return;
  try {
    const r = await fetch(`${URL_}/rest/v1/song_sync?select=song_id,median_offset,votes,open_flags`, { headers: headers() });
    if (!r.ok) return;
    const rows: (SyncEntry & { song_id: string })[] = await r.json();
    map = new Map(rows.map((x) => [x.song_id, x]));
    subs.forEach((f) => f());
  } catch {
    /* hors-ligne : on joue sans données communautaires */
  }
}

export const communityEntry = (yt: string) => map.get(yt);
export const isSongBanned = (yt: string) => isBanned(map.get(yt));

// --- Réglage par titre ---
const personal = (): Record<string, number> => readJSON("dtl_offsets", {});
export const hasPersonalOffset = (yt: string) => yt in personal();
export const getSongOffset = (yt: string) => resolveOffset(personal()[yt], map.get(yt));

const timers = new Map<string, ReturnType<typeof setTimeout>>();
/** `v = null` : retour à la valeur communautaire (supprime le réglage perso). */
export function saveSongOffset(yt: string, v: number | null) {
  const all = personal();
  if (v === null) delete all[yt];
  else all[yt] = clampOffset(v);
  ls.set("dtl_offsets", JSON.stringify(all));
  if (v === null || !communityEnabled) return;
  clearTimeout(timers.get(yt));
  timers.set(
    yt,
    setTimeout(() => {
      rpc("vote_offset", { p_song: yt, p_voter: voterId(), p_offset: all[yt] }).catch(() => {});
    }, 1500),
  );
}

// --- Signalement ---
const flaggedList = (): string[] => readJSON("dtl_flagged", []);
export const wasFlagged = (yt: string) => flaggedList().includes(yt);
export async function flagSong(song: Song, offset: number): Promise<boolean> {
  if (!communityEnabled) return false;
  try {
    const r = await rpc("flag_song", { p_song: song.yt, p_voter: voterId(), p_title: song.title, p_artist: song.artist, p_offset: offset });
    if (!r.ok) return false;
    ls.set("dtl_flagged", JSON.stringify([...flaggedList(), song.yt]));
    return true;
  } catch {
    return false;
  }
}
