import type { Category } from "../types";

/** Nombre de signalements ouverts à partir duquel un titre sort du tirage. */
export const FLAG_THRESHOLD = 3;

export interface SyncEntry {
  median_offset: number | null;
  votes: number;
  open_flags: number;
}

/** Décalage borné à ±10 s, au dixième de seconde. */
export const clampOffset = (v: number): number => Math.max(-10, Math.min(10, Math.round(v * 10) / 10));

/** Réglage personnel s'il existe, sinon médiane communautaire, sinon 0. */
export function resolveOffset(personal?: number, community?: Pick<SyncEntry, "median_offset" | "votes">): number {
  if (typeof personal === "number" && Number.isFinite(personal)) return clampOffset(personal);
  if (community && community.votes > 0 && community.median_offset != null) return clampOffset(community.median_offset);
  return 0;
}

/** Cale les horodatages d'une version vérifiée sur la vidéo. */
export const shiftLines = <T extends { t: number }>(lines: T[], off: number): T[] =>
  off ? lines.map((l) => ({ ...l, t: Math.max(0, Math.round((l.t + off) * 100) / 100) })) : lines;

export const isBanned = (e?: Pick<SyncEntry, "open_flags">): boolean => !!e && e.open_flags >= FLAG_THRESHOLD;

/** Catégories sans les titres retirés. Si tout est retiré, on garde l'original (le jeu doit rester jouable). */
export function playableCategories(cats: Category[], banned: (yt: string) => boolean): Category[] {
  const out = cats.map((c) => ({ ...c, songs: c.songs.filter((s) => !banned(s.yt)) }));
  return out.some((c) => c.songs.length < 2) ? cats : out;
}

/**
 * Un LRC est cohérent avec la vidéo s'il tient dedans : une dernière ligne datée après la fin de la vidéo
 * trahit des paroles calées sur une autre version (album, longue, etc.), donc décalées de plusieurs secondes.
 */
export function syncFits(lines: { t: number; text: string }[], dur: number): boolean {
  const timed = lines.filter((l) => l.t >= 0);
  if (!timed.length) return false;
  return timed[0].t < dur && timed[timed.length - 1].t <= dur + 1;
}
