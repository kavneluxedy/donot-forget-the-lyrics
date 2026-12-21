import confetti from "canvas-confetti";

const GOLD = ["#ffd23f", "#fff3b0", "#ffb703", "#ffffff", "#ff9f1c"];
const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

type Kind = "word" | "points" | "milestone" | "palier" | "jackpot";

/** Paillettes dorées. `origin` est en fractions de l'écran (0..1). */
export function burst(kind: Kind, origin: { x: number; y: number } = { x: 0.5, y: 0.6 }) {
  if (reduced()) return;
  const base = { colors: GOLD, shapes: ["star", "circle"] as confetti.Shape[], origin, disableForReducedMotion: true };
  if (kind === "word") {
    void confetti({ ...base, particleCount: 14, spread: 50, startVelocity: 18, scalar: 0.7, ticks: 70 });
  } else if (kind === "points") {
    void confetti({ ...base, particleCount: 40, spread: 80, startVelocity: 30, scalar: 0.9, ticks: 110 });
  } else if (kind === "milestone") {
    // Pluie de paillettes depuis le haut de l'écran
    const end = Date.now() + 1400;
    (function frame() {
      void confetti({ ...base, particleCount: 6, angle: 90, spread: 160, startVelocity: 12, gravity: 0.7, scalar: 1.1, origin: { x: Math.random(), y: -0.05 }, ticks: 220 });
      if (Date.now() < end) requestAnimationFrame(frame);
    })();
  } else if (kind === "palier") {
    void confetti({ ...base, particleCount: 90, spread: 100, startVelocity: 42, scalar: 1.1, origin: { x: 0.15, y: 0.75 }, angle: 60 });
    void confetti({ ...base, particleCount: 90, spread: 100, startVelocity: 42, scalar: 1.1, origin: { x: 0.85, y: 0.75 }, angle: 120 });
  } else {
    // Jackpot : feu d'artifice plein écran
    const end = Date.now() + 4000;
    const id = setInterval(() => {
      if (Date.now() > end) return clearInterval(id);
      void confetti({ ...base, particleCount: 70, spread: 360, startVelocity: 35, scalar: 1.2, ticks: 120, origin: { x: 0.1 + Math.random() * 0.8, y: 0.1 + Math.random() * 0.4 } });
    }, 260);
  }
}
