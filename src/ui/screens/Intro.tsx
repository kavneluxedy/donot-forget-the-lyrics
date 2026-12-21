import { motion } from "motion/react";
import { useEffect } from "react";
import { useLang } from "../../ctx";
import { sfx } from "../../media/sfx";

/** Entrée en scène : projecteurs, texte qui arrive ligne à ligne, présentation des candidats. */
export function Intro({ players, onDone }: { players: string[]; onDone: () => void }) {
  const { t } = useLang();
  useEffect(() => {
    sfx.palier(3);
    const id = setTimeout(onDone, 8200);
    return () => clearTimeout(id);
  }, [onDone]);
  const line = (delay: number) => ({ initial: { opacity: 0, y: 30, filter: "blur(8px)" }, animate: { opacity: 1, y: 0, filter: "blur(0px)" }, transition: { delay, duration: 0.7 } });
  return (
    <motion.section className="intro" exit={{ opacity: 0 }}>
      <motion.div className="beam b1" initial={{ opacity: 0, rotate: -40 }} animate={{ opacity: 0.55, rotate: [-40, -18, -30] }} transition={{ duration: 6 }} />
      <motion.div className="beam b2" initial={{ opacity: 0, rotate: 40 }} animate={{ opacity: 0.55, rotate: [40, 18, 30] }} transition={{ duration: 6 }} />
      <motion.h2 {...line(0.3)} className="neon">
        {t.welcome}
      </motion.h2>
      <motion.p {...line(2.2)}>{t.intro2}</motion.p>
      <motion.p {...line(4)}>{t.intro3}</motion.p>
      <div className="duelcards">
        {players.map((p, i) => (
          <motion.div key={p} className={`pcard p${i + 1}`} initial={{ x: i ? 300 : -300, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 5.6 + i * 0.4, type: "spring", stiffness: 120, damping: 14 }}>
            {p}
          </motion.div>
        ))}
      </div>
      <motion.p className="vs" {...line(6.4)}>
        {t.intro4(players[0], players[1])}
      </motion.p>
      <button className="sec skip" onClick={onDone}>
        {t.skipIntro}
      </button>
    </motion.section>
  );
}
