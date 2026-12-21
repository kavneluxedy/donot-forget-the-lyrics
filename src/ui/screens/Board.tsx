import { AnimatePresence, motion } from "motion/react";
import { useLang } from "../../ctx";
import { THEME_VALUES } from "../../game/rules";
import { sfx } from "../../media/sfx";
import type { Song, Theme } from "../../types";
import { Hud } from "../components/Hud";

interface Props {
  players: string[];
  scores: number[];
  turn: number;
  themes: Theme[];
  done: boolean[];
  picked: number; // thème ouvert (-1 = aucun)
  choices: Song[];
  onTheme: (idx: number) => void;
  onBack: () => void;
  onSong: (s: Song) => void;
}

/** Plateau : cinq thèmes qui arrivent en cascade ; le thème choisi s'ouvre sur deux chansons. */
export function Board({ players, scores, turn, themes, done, picked, choices, onTheme, onBack, onSong }: Props) {
  const { t } = useLang();
  const order = themes.map((_, i) => i).reverse(); // 50 en haut
  return (
    <motion.section className="board" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -40 }}>
      <Hud players={players} scores={scores} turn={turn} />
      <h2>{picked < 0 ? t.yourTurn(players[turn]) : t.pickSong}</h2>
      <AnimatePresence mode="wait">
        {picked < 0 ? (
          <motion.div key="themes" className="themes" exit={{ opacity: 0 }}>
            {order.map((idx, row) => (
              <motion.button
                key={themes[idx].id}
                className={`theme${done[idx] ? " played" : ""}`}
                disabled={done[idx]}
                initial={{ x: row % 2 ? 160 : -160, opacity: 0 }}
                animate={{ x: 0, opacity: done[idx] ? 0.35 : 1 }}
                transition={{ delay: 0.12 * row, type: "spring", stiffness: 160, damping: 16 }}
                whileHover={done[idx] ? undefined : { scale: 1.04, x: 6 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  sfx.click();
                  onTheme(idx);
                }}
              >
                <span className="val">{THEME_VALUES[idx]}</span>
                <span className="lab">{themes[idx].label}</span>
                <span className="muted">{t.pts}</span>
              </motion.button>
            ))}
          </motion.div>
        ) : (
          <motion.div key="songs" className="songs" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <p className="badge">
              {THEME_VALUES[picked]} {t.pts} · {themes[picked].label}
            </p>
            <div className="cards">
              {choices.map((s, i) => (
                <motion.button
                  key={s.yt}
                  className="songcard"
                  initial={{ rotateY: 90, opacity: 0 }}
                  animate={{ rotateY: 0, opacity: 1 }}
                  transition={{ delay: 0.15 + i * 0.2, type: "spring", stiffness: 140, damping: 14 }}
                  whileHover={{ scale: 1.05, rotate: i ? 1.5 : -1.5 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => {
                    sfx.click();
                    onSong(s);
                  }}
                >
                  <img alt="" src={`https://img.youtube.com/vi/${s.yt}/mqdefault.jpg`} loading="lazy" />
                  <span>{s.title}</span>
                  <small>{s.artist}</small>
                </motion.button>
              ))}
            </div>
            <button className="sec" onClick={onBack}>
              {t.back}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
