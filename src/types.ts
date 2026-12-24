export type Lang = "fr" | "en";

export interface Song {
  title: string;
  artist: string;
  yt: string; // identifiant de la vidéo YouTube
  dur: number; // durée de la vidéo en secondes
  // Synchro mesurée sur l'audio de la vidéo : version LRCLIB figée et décalage à lui appliquer.
  lrc?: number; // identifiant LRCLIB de la version vérifiée
  off?: number; // secondes à ajouter aux horodatages de cette version
  ok?: number[]; // index des lignes vérifiées : seuls débuts de trou autorisés
}

export interface Category {
  id: string;
  name: Record<Lang, string>;
  songs: Song[];
}

/** Un thème du plateau : deux titres se cachent derrière. */
export interface Theme {
  id: string;
  label: string;
  songs: Song[];
}

/** Ligne de paroles synchronisée (t = secondes) ou simple (t = -1). */
export interface Line {
  t: number;
  text: string;
}

/** Un mot du trou : `core` est ce qu'on doit saisir, `lead`/`trail` la ponctuation autour. */
export interface Token {
  lead: string;
  core: string;
  trail: string;
  back?: true; // texte entre parenthèses : jamais masqué
}

/** Fenêtre de paroles : les `n` premiers mots à partir de la ligne `start` sont masqués. */
export interface GapWindow {
  start: number; // index de la première ligne du trou
  end: number; // index de la dernière ligne touchée par le trou
  lines: Token[][]; // lignes start..end découpées en mots
  n: number; // nombre de mots masqués
  target: string[]; // mots attendus (core)
}
