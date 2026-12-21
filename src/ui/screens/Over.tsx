import { motion } from "motion/react";
import { useEffect, useMemo } from "react";
import { useLang } from "../../ctx";
import { burst } from "../../media/sparkles";
import { ScoreTicker } from "../components/ScoreTicker";

interface Props {
  players: string[];
  scores: number[];
  winnings: number;
  finalist: string;
  onAgain: () => void;
  onMenu: () => void;
}

const eur = (n: number) => n.toLocaleString("fr-FR").replace(/ /g, " ") + " €";

export function Over({ players, scores, winnings, finalist, onAgain, onMenu }: Props) {
  const { t } = useLang();
  const best = useMemo(() => {
    let b = winnings;
    try {
      b = Math.max(winnings, +(localStorage.dtl2_best || 0));
      localStorage.dtl2_best = String(b);
    } catch {
      /* ignore */
    }
    return b;
  }, [winnings]);
  useEffect(() => {
    if (winnings > 0) burst("palier");
  }, [winnings]);
  return (
    <motion.section className="over center" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
      <h2 className="neon">{t.overTitle}</h2>
      <p>
        {players.map((p, i) => (
          <span key={i} className={`p${i + 1}`}>
            {p} : <b>{scores[i]}</b> {t.pts}
            {i < players.length - 1 ? " · " : ""}
          </span>
        ))}
      </p>
      <p>
        {t.gained} ({finalist})
      </p>
      <p className="gain">
        <ScoreTicker value={winnings} format={eur} />
      </p>
      <p className="muted">{t.best(eur(best))}</p>
      <div className="row">
        <button className="gold" onClick={onAgain}>
          {t.again}
        </button>
        <button className="sec" onClick={onMenu}>
          {t.menu}
        </button>
      </div>
    </motion.section>
  );
}
