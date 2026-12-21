import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useLang } from "../../ctx";
import { MILESTONES } from "../../game/rules";
import { burst } from "../../media/sparkles";
import { sfx } from "../../media/sfx";
import { ScoreTicker } from "./ScoreTicker";

interface Props {
  players: string[];
  scores: number[];
  turn: number;
}

/** Scores animés ; une pluie de paillettes à chaque seuil de points franchi. */
export function Hud({ players, scores, turn }: Props) {
  const { t } = useLang();
  const total = scores.reduce((a, b) => a + b, 0);
  const prev = useRef(total);
  const [banner, setBanner] = useState<number | null>(null);
  useEffect(() => {
    const crossed = MILESTONES.filter((m) => prev.current < m && total >= m).pop();
    prev.current = total;
    if (crossed) {
      setBanner(crossed);
      burst("milestone");
      sfx.palier(2);
      const id = setTimeout(() => setBanner(null), 2400);
      return () => clearTimeout(id);
    }
  }, [total]);
  return (
    <div className="hud">
      {players.map((p, i) => (
        <motion.div key={p + i} className={`score p${i + 1}${turn === i ? " active" : ""}`} animate={{ scale: turn === i ? 1.06 : 1 }}>
          <small>{p}</small>
          <b>
            <ScoreTicker value={scores[i]} />
          </b>
        </motion.div>
      ))}
      <div className="progress" aria-hidden>
        <motion.i animate={{ width: `${Math.min(100, (Math.max(...scores) / MILESTONES[MILESTONES.length - 1]) * 100)}%` }} />
        {MILESTONES.map((m) => (
          <span key={m} className={Math.max(...scores) >= m ? "hit" : ""} style={{ left: `${(m / MILESTONES[MILESTONES.length - 1]) * 100}%` }}>
            ★
          </span>
        ))}
      </div>
      {banner && (
        <motion.div className="banner" initial={{ scale: 0.3, opacity: 0, rotate: -8 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} exit={{ opacity: 0 }}>
          ✨ {t.milestone(banner)} ✨
        </motion.div>
      )}
    </div>
  );
}
