import type { Line, Token } from "../types";

/** Minuscules, sans accents, uniquement a-z0-9. */
export const norm = (s: string): string =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]/g, "");

/** Paroles synchronisées « [mm:ss.xx] texte » → lignes. */
export function parseLRC(src: string): Line[] {
  return src
    .split("\n")
    .map((l) => l.match(/^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/))
    .filter((m): m is RegExpMatchArray => !!m)
    .map((m) => ({ t: +m[1] * 60 + +m[2], text: m[3].trim() }));
}

const opens = (s: string) => (s.match(/[(\[]/g) || []).length;
const closes = (s: string) => (s.match(/[)\]]/g) || []).length;

/** Découpe un texte en mots ; la ponctuation seule (« - », « « ») se colle au mot voisin. Les mots entre parenthèses sont marqués `back`. */
export function tokenize(text: string): Token[] {
  const out: Token[] = [];
  let pending = "";
  let depth = 0;
  for (const w of text.trim().split(/\s+/).filter(Boolean)) {
    if (!norm(w)) {
      depth = Math.max(0, depth + opens(w) - closes(w));
      if (out.length && !pending) out[out.length - 1].trail += " " + w;
      else pending += w;
      continue;
    }
    const m = w.match(/^([("¿¡«“\[-]*)([\s\S]*?)([.,!?;:)\]"…»”-]*)$/)!;
    const lead = pending + m[1];
    const tok: Token = { lead, core: m[2] || w, trail: m[3] };
    if (depth + opens(lead) > 0) tok.back = true;
    out.push(tok);
    depth = Math.max(0, depth + opens(lead) - closes(tok.core + tok.trail));
    pending = "";
  }
  return out;
}

/** Les mots réellement à deviner (hors backs). */
export const sung = (toks: Token[]): Token[] => toks.filter((t) => !t.back);

/** Compare mot à mot ce que le joueur a saisi à ce qui était attendu. */
export function compareWords(answer: string, target: string[]): boolean[] {
  const given = answer.trim().split(/\s+/).filter(Boolean);
  // Si le joueur n'a pas mis d'espaces mais que tout colle, on accepte.
  if (norm(answer) === norm(target.join(" "))) return target.map(() => true);
  return target.map((t, i) => norm(given[i] ?? "") === norm(t));
}

export const isCorrect = (answer: string, target: string[]): boolean =>
  norm(answer) === norm(target.join(" "));
