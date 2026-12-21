import { clampOffset } from "../game/sync";
import type { Line } from "../types";
import { getSongOffset, saveSongOffset } from "./community";

// Lecteur YouTube unique (IFrame API). Gère l'anti-triche (son coupé, image masquée, remise en pause)
// et les pubs : on ne peut pas les retirer, on rend seulement cliquable la zone « Ignorer ».

interface YTPlayer {
  loadVideoById(o: { videoId: string; startSeconds: number }): void;
  playVideo(): void;
  pauseVideo(): void;
  stopVideo(): void;
  seekTo(s: number, allow: boolean): void;
  mute(): void;
  unMute(): void;
  setVolume(v: number): void;
  getCurrentTime(): number;
  getPlayerState(): number;
  getIframe(): HTMLIFrameElement;
}
declare global {
  interface Window {
    YT: { Player: new (el: HTMLElement, o: unknown) => YTPlayer };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export interface YTView {
  ad: boolean; // une pub est en cours
  veil: boolean; // image masquée pendant la recherche du mot
  visible: boolean;
  needPlay: boolean; // lecture auto bloquée : bouton ▶
}
let view: YTView = { ad: false, veil: false, visible: false, needPlay: false };
const subs = new Set<() => void>();
export const ytStore = {
  subscribe(cb: () => void) {
    subs.add(cb);
    return () => void subs.delete(cb);
  },
  get: () => view,
};
const set = (p: Partial<YTView>) => {
  view = { ...view, ...p };
  subs.forEach((f) => f());
};

let host: HTMLElement | null = null;
let player: YTPlayer | null = null;
let loading: Promise<YTPlayer> | null = null;
let lockedAt: number | null = null; // point d'arrêt pendant la recherche du mot
let replaying = false;
let errored = false;

export const setHost = (el: HTMLElement | null) => {
  host = el;
};

let offset = 0;
let offsetYt = "";
/** Fixe le titre en cours : son décalage = réglage perso, sinon médiane communautaire. */
export function useSongOffset(yt: string) {
  offsetYt = yt;
  offset = getSongOffset(yt);
}
export const getOffset = () => offset;
/** `v = null` : retour à la valeur communautaire. */
export function setOffset(v: number | null) {
  saveSongOffset(offsetYt, v === null ? null : clampOffset(v));
  offset = getSongOffset(offsetYt);
}

export function loadYT(): Promise<YTPlayer> {
  if (loading) return loading;
  loading = new Promise<YTPlayer>((res, rej) => {
    const fail = () => {
      loading = null;
      rej(new Error("YouTube indisponible"));
    };
    window.onYouTubeIframeAPIReady = () => {
      if (!host) return fail();
      const inner = document.createElement("div");
      host.append(inner);
      player = new window.YT.Player(inner, {
        playerVars: { controls: 0, disablekb: 1, playsinline: 1, rel: 0, iv_load_policy: 3, fs: 0 },
        events: {
          onReady: () => {
            try {
              player!.getIframe().tabIndex = -1;
            } catch {
              /* ignore */
            }
            res(player!);
          },
          onError: () => {
            errored = true;
          },
          // Anti-triche : pendant que le trou est affiché, toute relance (touche média…) est coupée
          onStateChange: (e: { data: number }) => {
            if (e.data === 1 && lockedAt !== null && !replaying) player?.pauseVideo();
          },
        },
      });
    };
    const sc = document.createElement("script");
    sc.src = "https://www.youtube.com/iframe_api";
    sc.onerror = fail;
    document.head.append(sc);
    setTimeout(() => {
      if (!player) fail();
    }, 10000);
  });
  return loading;
}

setInterval(() => {
  if (lockedAt === null || replaying || !player) return;
  try {
    if (player.getPlayerState() === 1) {
      player.pauseVideo();
      player.seekTo(lockedAt, true);
    }
  } catch {
    /* ignore */
  }
}, 200);

const lock = (at: number) => {
  lockedAt = at;
  try {
    player!.pauseVideo();
    player!.mute();
  } catch {
    /* ignore */
  }
  set({ veil: true, needPlay: false });
};
const unlock = () => {
  lockedAt = null;
  try {
    player?.unMute();
  } catch {
    /* ignore */
  }
  set({ veil: false });
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function stopAll() {
  lockedAt = null;
  replaying = false;
  try {
    player?.pauseVideo();
  } catch {
    /* ignore */
  }
  set({ ad: false, needPlay: false, veil: false, visible: false });
}
export const manualPlay = () => {
  try {
    player?.playVideo();
  } catch {
    /* ignore */
  }
};

export interface ListenArgs {
  vid: string;
  lines: Line[];
  i: number; // ligne où commence le trou
  dead: () => boolean;
  onLine: (text: string) => void;
}

/** Joue depuis le début (karaoké) et s'arrête juste avant le trou. ok=false → on continue sans musique. */
export function listen(a: ListenArgs): Promise<{ ok: boolean }> {
  return new Promise((resolve) => {
    errored = false;
    const ti = a.lines[a.i].t;
    unlock();
    set({ visible: true, ad: false, needPlay: false });
    try {
      player!.setVolume(100);
      player!.loadVideoById({ videoId: a.vid, startSeconds: 0 });
    } catch {
      set({ visible: false });
      return resolve({ ok: false });
    }
    const t0 = performance.now();
    let shown = -2;
    let adT = 0;
    let prevC = 0;
    let sawAd = false;
    let adMax = 0;
    const finish = (ok: boolean) => {
      clearInterval(w);
      set({ ad: false, needPlay: false });
      resolve({ ok });
    };
    const w = setInterval(() => {
      if (a.dead()) return finish(false);
      const st = player!.getPlayerState();
      const c = player!.getCurrentTime() || 0;
      const el = (performance.now() - t0) / 1000;
      // Pub : le temps avance alors que le lecteur n'est ni en lecture ni en mise en mémoire.
      // Après la pub, la chanson repart à 0 : on attend que le temps redescende.
      if (st !== 1 && st !== 3 && c > prevC + 0.01) {
        sawAd = true;
        adMax = c;
      }
      if (sawAd && c < adMax - 0.3) sawAd = false;
      prevC = c;
      set({ ad: sawAd, needPlay: !(st === 1 || st === 3 || el < 2.5 || sawAd) });
      if (sawAd) {
        adT += 0.06; // le chrono d'abandon est gelé pendant la pub
        return;
      }
      if (errored || (el - adT > 15 && c < 0.5)) {
        try {
          player!.stopVideo();
        } catch {
          /* ignore */
        }
        set({ visible: false });
        return finish(false);
      }
      if (st !== 1) return;
      let k = -1;
      for (let j = 0; j < a.i; j++) if (a.lines[j].t + offset <= c) k = j;
      if (k !== shown) {
        shown = k;
        a.onLine(k >= 0 && a.lines[k].text ? a.lines[k].text : "🎵 …");
      }
      if (c >= Math.max(0, ti + offset) - 0.25) {
        lock(c);
        finish(true);
      }
    }, 60);
  });
}

/** Réécoute les paroles d'avant le trou, puis recoupe au même point d'arrêt. */
export async function replay(lines: Line[], i: number, dead: () => boolean) {
  if (replaying || lockedAt === null || !player) return;
  const stopAt = lockedAt;
  const ti = lines[i].t;
  const end = Math.max(0, ti + offset) - 0.25;
  let s = (lines[i - 2] || lines[i - 1] || { t: 0 }).t;
  s = Math.min(ti - 4, Math.max(ti - 12, s));
  const from = Math.max(0, s + offset);
  replaying = true;
  try {
    unlock();
    player.seekTo(from, true);
    player.playVideo();
    const limit = performance.now() + (end - from + 5) * 1000;
    while (!dead() && performance.now() < limit) {
      await sleep(60);
      if (player.getPlayerState() === 1 && (player.getCurrentTime() || 0) >= end) break;
    }
  } catch {
    /* ignore */
  }
  replaying = false;
  if (!dead()) {
    lock(stopAt);
    try {
      player.seekTo(stopAt, true);
    } catch {
      /* ignore */
    }
  }
}

/**
 * Après la réponse : la chanson reprend au début du trou et continue jusqu’au bout,
 * en envoyant l’index de la ligne chantée (karaoké). Se termine à la fin de la vidéo ou quand dead() devient vrai.
 */
export async function singAlong(lines: Line[], i: number, dead: () => boolean, onLine: (k: number) => void) {
  if (!player) return;
  try {
    unlock();
    player.setVolume(100);
    player.seekTo(Math.max(0, lines[i].t + offset), true);
    player.playVideo();
  } catch {
    return;
  }
  let shown = -1;
  while (!dead()) {
    await sleep(100);
    try {
      const st = player.getPlayerState();
      if (st === 0) return; // vidéo terminée
      if (st !== 1) continue;
      const c = player.getCurrentTime() || 0;
      let k = i;
      for (let j = i + 1; j < lines.length; j++) if (lines[j].t + offset <= c) k = j;
      if (k !== shown) {
        shown = k;
        onLine(k);
      }
    } catch {
      return;
    }
  }
}
