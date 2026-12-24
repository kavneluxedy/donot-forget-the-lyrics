/** Valeur des 5 thèmes de la manche, du plus facile au plus difficile. */
export const THEME_VALUES = [10, 20, 30, 40, 50] as const;

/** Intervalle de mots à trouver selon la valeur du thème. */
export const WORDS_BY_VALUE: Record<number, [number, number]> = {
  10: [2, 2],
  20: [2, 3],
  30: [3, 3],
  40: [4, 4],
  50: [5, 5],
};

/** Paliers de la finale : gain et intervalle de mots. */
export const PALIERS = [
  { gain: 1000, words: [2, 3] },
  { gain: 2000, words: [3, 5] },
  { gain: 5000, words: [6, 8] },
  { gain: 10000, words: [9, 12] },
  { gain: 20000, words: [13, 18] },
] as const;

export const randIn = (lo: number, hi: number): number => lo + Math.floor(Math.random() * (hi - lo + 1));
export const wordsForValue = (v: number): number => randIn(...WORDS_BY_VALUE[v]);
export const wordsForPalier = (i: number): number => randIn(PALIERS[i].words[0], PALIERS[i].words[1]);

/** Gain conservé si on échoue au palier `reached` (0 = rien) : somme du dernier palier validé. */
export const gainAfter = (validated: number): number => (validated > 0 ? PALIERS[validated - 1].gain : 0);

/** Le Maestro (joueur 2 en duel) garde la place en cas d'égalité. */
export function finalist(scores: number[]): number {
  if (scores.length === 1) return 0;
  return scores[0] > scores[1] ? 0 : 1;
}

/** Seuils de points de la manche : pluie de paillettes à chaque seuil franchi (max 150 = 10+20+30+40+50). */
export const MILESTONES = [50, 100, 150] as const;
