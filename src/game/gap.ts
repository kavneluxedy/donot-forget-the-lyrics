import type { GapWindow, Line } from "../types";
import { norm, sung, tokenize } from "./text";

/** Index minimal de la première ligne d'un trou : la musique doit d'abord se lancer. */
export const MIN_LINE = 4;

const strong = (w: string) => norm(w).length >= 4;

/** Lignes qui reviennent au moins 2 fois (refrain). */
export function chorusSet(lines: Line[]): Set<string> {
  const c: Record<string, number> = {};
  lines.forEach((l) => {
    const k = norm(l.text);
    if (k) c[k] = (c[k] || 0) + 1;
  });
  return new Set(Object.keys(c).filter((k) => c[k] >= 2));
}

/**
 * Construit une fenêtre de `n` mots masqués qui commence au début de la ligne `start`
 * et peut déborder sur les lignes suivantes. Renvoie null si la place manque
 * ou si une ligne touchée est vide.
 */
export function buildWindow(lines: Line[], start: number, n: number): GapWindow | null {
  const toks: GapWindow["lines"] = [];
  let count = 0;
  let k = start;
  while (count < n) {
    const l = lines[k];
    if (!l || !l.text.trim()) return null;
    const t = tokenize(l.text);
    toks.push(t);
    count += sung(t).length;
    k++;
  }
  if (!lines[k] && count === n) {
    // le trou finit la chanson : pas de ligne suivante pour caler la durée de la révélation
    return null;
  }
  const flat = toks.flat();
  const first = sung(flat).slice(0, n);
  if (!first.some((w) => strong(w.core))) return null;
  return { start, end: k - 1, lines: toks, n, target: first.map((w) => w.core) };
}

/** Indices de lignes de départ possibles pour un trou de `n` mots. */
export function candidates(
  lines: Line[],
  n: number,
  opts: { min: number; max: number; noChorus?: boolean },
): number[] {
  const ch = opts.noChorus ? chorusSet(lines) : null;
  const out: number[] = [];
  for (let i = MIN_LINE; i < lines.length; i++) {
    const t = lines[i].t;
    if (t >= 0 && (t < opts.min || t > opts.max)) continue;
    if (ch && ch.has(norm(lines[i].text))) continue;
    if (sung(tokenize(lines[i].text)).length < 3) continue;
    if (buildWindow(lines, i, n)) out.push(i);
  }
  return out;
}
