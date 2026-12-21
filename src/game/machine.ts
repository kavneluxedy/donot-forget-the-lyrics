import type { Song, Theme } from "../types";
import { THEME_VALUES } from "./rules";

export type Stage = "home" | "intro" | "board" | "pick" | "play" | "final" | "over";

export interface State {
  stage: Stage;
  players: string[]; // 1 ou 2 joueurs
  scores: number[];
  turn: number; // joueur qui choisit/joue
  themes: Theme[]; // themes[k] vaut THEME_VALUES[k] points
  done: boolean[];
  themeIdx: number; // thème en cours
  choices: Song[]; // les deux titres proposés
  song: Song | null;
  used: string[]; // vidéos déjà jouées
  winnings: number; // gains de la finale
  lastGain: number; // points du dernier thème (animation)
}

export const initial: State = {
  stage: "home",
  players: [],
  scores: [],
  turn: 0,
  themes: [],
  done: [],
  themeIdx: -1,
  choices: [],
  song: null,
  used: [],
  winnings: 0,
  lastGain: 0,
};

export type Action =
  | { type: "START"; players: string[]; themes: Theme[] }
  | { type: "INTRO_DONE" }
  | { type: "PICK_THEME"; idx: number; choices: Song[] }
  | { type: "BACK_TO_BOARD" }
  | { type: "PICK_SONG"; song: Song }
  | { type: "ROUND_DONE"; good: boolean }
  | { type: "FINAL_DONE"; winnings: number }
  | { type: "QUIT" };

export function reducer(s: State, a: Action): State {
  switch (a.type) {
    case "START":
      return {
        ...initial,
        stage: "intro",
        players: a.players,
        scores: a.players.map(() => 0),
        themes: a.themes,
        done: a.themes.map(() => false),
      };
    case "INTRO_DONE":
      return s.stage === "intro" ? { ...s, stage: "board" } : s;
    case "PICK_THEME":
      if (s.stage !== "board" || s.done[a.idx]) return s;
      return { ...s, stage: "pick", themeIdx: a.idx, choices: a.choices };
    case "BACK_TO_BOARD":
      return s.stage === "pick" ? { ...s, stage: "board", themeIdx: -1, choices: [] } : s;
    case "PICK_SONG":
      return s.stage === "pick" ? { ...s, stage: "play", song: a.song, used: [...s.used, a.song.yt] } : s;
    case "ROUND_DONE": {
      if (s.stage !== "play") return s;
      const value = THEME_VALUES[s.themeIdx];
      const scores = s.scores.map((v, i) => (i === s.turn && a.good ? v + value : v));
      const done = s.done.map((d, i) => d || i === s.themeIdx);
      return {
        ...s,
        scores,
        done,
        lastGain: a.good ? value : 0,
        turn: (s.turn + 1) % s.players.length,
        song: null,
        choices: [],
        themeIdx: -1,
        stage: done.every(Boolean) ? "final" : "board",
      };
    }
    case "FINAL_DONE":
      return s.stage === "final" ? { ...s, stage: "over", winnings: a.winnings } : s;
    case "QUIT":
      return { ...initial };
  }
}
