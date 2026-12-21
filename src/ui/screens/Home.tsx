import { motion } from "motion/react";
import { useState } from "react";
import { useLang } from "../../ctx";
import { initAudio, sfx } from "../../media/sfx";
import type { Lang } from "../../types";

interface Props {
  lang: Lang;
  onLang: (l: Lang) => void;
  onStart: (players: string[]) => void;
}

export function Home({ lang, onLang, onStart }: Props) {
  const { t } = useLang();
  const [duel, setDuel] = useState(false);
  const [n1, setN1] = useState("");
  const [n2, setN2] = useState("");
  return (
    <motion.section className="home" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.05 }}>
      <motion.h1 initial={{ y: -60, opacity: 0, scale: 0.7 }} animate={{ y: 0, opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 140, damping: 12 }}>
        🎤 <span className="neon">{t.title}</span>
      </motion.h1>
      <motion.p className="muted" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
        {t.tagline}
      </motion.p>
      <div className="row">
        {(["fr", "en"] as Lang[]).map((l) => (
          <button key={l} className={l === lang ? "on" : "sec"} onClick={() => onLang(l)}>
            {l === "fr" ? "🇫🇷 Français" : "🇬🇧 English"}
          </button>
        ))}
      </div>
      <h3>{t.players}</h3>
      <div className="row">
        <button className={!duel ? "on" : "sec"} onClick={() => setDuel(false)}>
          {t.solo}
        </button>
        <button className={duel ? "on" : "sec"} onClick={() => setDuel(true)}>
          {t.duel}
        </button>
      </div>
      <div className="names">
        <input value={n1} onChange={(e) => setN1(e.target.value)} placeholder={t.p1} maxLength={14} />
        {duel && <input value={n2} onChange={(e) => setN2(e.target.value)} placeholder={t.p2} maxLength={14} />}
      </div>
      <motion.button
        className="gold big"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => {
          initAudio();
          sfx.click();
          onStart(duel ? [n1.trim() || t.p1, n2.trim() || t.p2] : [n1.trim() || t.p1]);
        }}
      >
        {t.start}
      </motion.button>
      <p className="muted small">{t.credits}</p>
    </motion.section>
  );
}
