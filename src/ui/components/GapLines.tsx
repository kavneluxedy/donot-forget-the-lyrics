import { motion } from "motion/react";
import type { GapWindow } from "../../types";

interface Props {
  win: GapWindow;
  context?: string; // ligne chantée juste avant le trou
  revealed: number; // nombre de mots dévoilés
  checks: boolean[]; // bon/mauvais par mot
  given: string[]; // ce que le joueur a saisi
  initials: boolean; // joker : première lettre de chaque mot
  focus: number; // index du mot qui a le « focus » du suspense (-1 = aucun)
  singing?: number; // ligne de la fenêtre en train d'être chantée (après la révélation)
}

/** Les paroles avec les tirets jaunes ; chaque mot sort de son tiret à la révélation. */
export function GapLines({ win, context, revealed, checks, given, initials, focus, singing }: Props) {
  let k = 0;
  return (
    <div className="gap-lines">
      {context && <p className="ctx">{context}</p>}
      {win.lines.map((line, li) => (
        <p className={`lyric${singing === li ? " sing" : ""}`} key={li}>
          {line.map((tok, wi) => {
            const idx = tok.back ? -1 : k++;
            const inGap = idx >= 0 && idx < win.n;
            if (!inGap)
              return (
                <span key={wi} className="w">
                  {tok.lead + tok.core + tok.trail}{" "}
                </span>
              );
            const shown = idx < revealed;
            const ok = checks[idx];
            return (
              <span key={wi} className="w">
                {tok.lead}
                {shown ? (
                  <motion.span
                    className={`gword ${ok ? "ok" : "ko"}`}
                    initial={{ scale: 0.3, y: 16, opacity: 0 }}
                    animate={ok ? { scale: [0.3, 1.25, 1], y: 0, opacity: 1 } : { scale: 1, y: 0, opacity: 1, x: [0, -8, 8, -5, 5, 0] }}
                    transition={{ type: "spring", stiffness: 380, damping: 14 }}
                  >
                    {!ok && given[idx] && <s className="given">{given[idx]}</s>}
                    {tok.core}
                  </motion.span>
                ) : (
                  <motion.span
                    className={`dash${focus === idx ? " hot" : ""}`}
                    style={{ minWidth: `${Math.max(3, tok.core.length)}ch` }}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ delay: 0.05 * idx, duration: 0.25 }}
                  >
                    {initials ? tok.core[0] : " "}
                  </motion.span>
                )}
                {tok.trail}{" "}
              </span>
            );
          })}
        </p>
      ))}
    </div>
  );
}
