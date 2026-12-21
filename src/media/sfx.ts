// Bruitages synthétisés (Web Audio) : aucun fichier audio à charger.
let ac: AudioContext | null = null;
let muted = false;
try {
  muted = localStorage.dtl_mute === "1";
} catch {
  /* stockage indisponible */
}

export const isMuted = () => muted;
export function setMuted(m: boolean) {
  muted = m;
  try {
    localStorage.dtl_mute = m ? "1" : "0";
  } catch {
    /* ignore */
  }
}
export function initAudio() {
  try {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ac = ac || new Ctor();
    void ac.resume();
  } catch {
    /* pas d'audio */
  }
}

function beep(freq: number, dur: number, vol = 0.2, wave: OscillatorType = "square", delay = 0) {
  if (muted || !ac) return;
  const o = ac.createOscillator();
  const g = ac.createGain();
  const t = ac.currentTime + delay;
  o.type = wave;
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + dur);
}

export const buzz = (ms: number | number[]) => {
  if (!muted) {
    try {
      navigator.vibrate?.(ms);
    } catch {
      /* ignore */
    }
  }
};

export const sfx = {
  click: () => beep(520, 0.05, 0.1, "triangle"),
  /** Roulement de tambour qui monte : durée en ms. */
  roll(ms: number) {
    const n = Math.floor(ms / 55);
    for (let i = 0; i < n; i++) beep(160 + i * 6, 0.05, 0.05 + (i / n) * 0.12, "sawtooth", (i * 55) / 1000);
  },
  right: () => {
    beep(784, 0.12, 0.2, "triangle");
    beep(1175, 0.18, 0.2, "triangle", 0.09);
  },
  wrong: () => {
    beep(196, 0.25, 0.22, "sawtooth");
    beep(147, 0.35, 0.22, "sawtooth", 0.14);
  },
  /** Petite fanfare pour une bonne réponse ou un seuil de points. */
  ding() {
    [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.22, 0.2, "triangle", i * 0.09));
  },
  /** Palier de la finale : fanfare montante, plus longue pour les gros paliers. */
  palier(level: number) {
    const base = [523, 587, 659, 784, 880, 988, 1175];
    for (let i = 0; i < 3 + level; i++) beep(base[i % base.length] * (i >= 7 ? 2 : 1), 0.25, 0.2, "triangle", i * 0.1);
  },
};
