import { AnimatePresence, motion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import { useLang } from "../../ctx";
import { PALIERS, gainAfter, wordsForPalier } from "../../game/rules";
import { burst } from "../../media/sparkles";
import { sfx } from "../../media/sfx";
import type { Song } from "../../types";
import { ScoreTicker } from "../components/ScoreTicker";
import { RoundScreen } from "./RoundScreen";

const eur = (n: number) => n.toLocaleString("fr-FR").replace(/ /g, " ") + " €";

interface Props {
  name: string;
  pickTwo: (used: Set<string>) => Song[];
  oneRandom: (used: Set<string>) => Song;
  onFinish: (winnings: number) => void;
}

/** Finale : cinq paliers, une chanson à choisir parmi deux à chaque fois, un joker initiales. */
export function Final({ name, pickTwo, oneRandom, onFinish }: Props) {
  const { t } = useLang();
  const [step, setStep] = useState<"intro" | "pick" | "play" | "result">("intro");
  const [level, setLevel] = useState(0); // paliers validés
  const [song, setSong] = useState<Song | null>(null);
  const [jokerUsed, setJokerUsed] = useState(false);
  const [lost, setLost] = useState(false);
  const usedRef = useRef(new Set<string>()); // chansons déjà jouées en finale
  const choices = useMemo(() => (step === "pick" ? pickTwo(usedRef.current) : []), [step, level]); // eslint-disable-line react-hooks/exhaustive-deps
  const n = useMemo(() => (step === "play" ? wordsForPalier(level) : 0), [step, level]);

  const finish = (validated: number, failed: boolean) => {
    setLost(failed);
    setStep("result");
    setLevel(validated);
  };

  return (
    <motion.section className="final" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <Ladder validated={level} current={step === "result" ? -1 : level} />
      <div className="finalmain">
        <AnimatePresence mode="wait">
          {step === "intro" && (
            <motion.div key="i" className="center" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}>
              <h2 className="neon big">{t.finalTitle}</h2>
              <p>{t.finalSub(name)}</p>
              <p className="muted">{t.final0}</p>
              <button
                className="gold big"
                onClick={() => {
                  sfx.palier(4);
                  burst("palier");
                  setStep("pick");
                }}
              >
                {t.start}
              </button>
            </motion.div>
          )}
          {step === "pick" && (
            <motion.div key={"p" + level} className="songs" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <h2>{t.finalPick(eur(PALIERS[level].gain))}</h2>
              <p className="muted">{t.words(PALIERS[level].words[0]) + " – " + t.words(PALIERS[level].words[1])}</p>
              <div className="cards">
                {choices.map((s, i) => (
                  <motion.button key={s.yt} className="songcard" initial={{ rotateY: 90, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} transition={{ delay: 0.15 + i * 0.2 }} whileHover={{ scale: 1.05 }} onClick={() => { usedRef.current.add(s.yt); setSong(s); setStep("play"); }}>
                    <img alt="" src={`https://img.youtube.com/vi/${s.yt}/mqdefault.jpg`} loading="lazy" />
                    <span>{s.title}</span>
                    <small>{s.artist}</small>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}
          {step === "play" && song && (
            <RoundScreen
              key={song.yt + level}
              song={song}
              n={n}
              label={eur(PALIERS[level].gain)}
              allowJoker={!jokerUsed}
              alt={() => oneRandom(usedRef.current)}
              onDone={({ good, joker }) => {
                if (joker) setJokerUsed(true);
                if (good) {
                  const v = level + 1;
                  sfx.palier(v);
                  burst(v === PALIERS.length ? "jackpot" : "palier");
                  if (v === PALIERS.length) finish(v, false);
                  else {
                    setLevel(v);
                    setStep("pick");
                  }
                } else finish(level, true);
              }}
            />
          )}
          {step === "result" && (
            <motion.div key="r" className="center" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
              <h2 className={lost ? "" : "neon big"}>{lost ? t.overTitle : t.overWin}</h2>
              <p className="gain">
                <ScoreTicker value={gainAfter(level)} format={eur} />
              </p>
              <button className="gold big" onClick={() => onFinish(gainAfter(level))}>
                {t.next}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.section>
  );
}

/** Échelle des paliers : s'allume au fur et à mesure. */
function Ladder({ validated, current }: { validated: number; current: number }) {
  return (
    <ol className="ladder">
      {PALIERS.map((_, i) => i).reverse().map((i) => (
        <motion.li
          key={i}
          className={i < validated ? "won" : i === current ? "now" : ""}
          animate={i === current ? { scale: [1, 1.08, 1] } : { scale: 1 }}
          transition={{ repeat: i === current ? Infinity : 0, duration: 1.6 }}
        >
          <span>{i + 1}</span>
          {eur(PALIERS[i].gain)}
        </motion.li>
      ))}
    </ol>
  );
}
