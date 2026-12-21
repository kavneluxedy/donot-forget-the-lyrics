import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLang } from "../../ctx";
import { compareWords, isCorrect } from "../../game/text";
import { prepareRound, type Prepared } from "../../media/prepare";
import { burst } from "../../media/sparkles";
import { sfx } from "../../media/sfx";
import { communityEnabled, communityEntry, communityStore, flagSong, wasFlagged } from "../../media/community";
import { getOffset, listen, manualPlay, replay, setOffset, singAlong, stopAll, useSongOffset, ytStore } from "../../media/youtube";
import type { Song } from "../../types";
import { GapLines } from "../components/GapLines";

interface Props {
  song: Song;
  n: number; // mots à trouver
  label: string; // « 30 pts », « 5 000 € »…
  allowJoker?: boolean;
  onDone: (r: { good: boolean; joker: boolean }) => void;
  alt: () => Song; // autre chanson si celle-ci ne se charge pas
}

type Phase = "loading" | "listen" | "guess" | "reveal" | "done" | "error";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function RoundScreen({ song, n, label, allowJoker, onDone, alt }: Props) {
  const { t } = useLang();
  const [phase, setPhase] = useState<Phase>("loading");
  const [prep, setPrep] = useState<Prepared | null>(null);
  const [karaoke, setKaraoke] = useState("");
  const [answer, setAnswer] = useState("");
  const [revealed, setRevealed] = useState(0);
  const [focus, setFocus] = useState(-1);
  const [checks, setChecks] = useState<boolean[]>([]);
  const [given, setGiven] = useState<string[]>([]);
  const [good, setGood] = useState<boolean | null>(null);
  const [joker, setJoker] = useState(false);
  const [music, setMusic] = useState(true);
  const [replaying, setReplaying] = useState(false);
  const [offset, setOff] = useState(0);
  const [flagged, setFlagged] = useState(() => wasFlagged(song.yt));
  const [singLine, setSingLine] = useState(-1); // ligne chantée après la révélation
  const [ended, setEnded] = useState(false); // chanson terminée
  const dead = useRef(false);
  const audio = useRef<HTMLAudioElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const yt = useSyncExternalStore(ytStore.subscribe, ytStore.get);
  useSyncExternalStore(communityStore.subscribe, communityStore.get);
  const isDead = () => dead.current;

  useEffect(() => {
    dead.current = false;
    (async () => {
      let s = song;
      let p: Prepared | null = null;
      for (let tries = 0; tries < 5 && !p; tries++) {
        try {
          p = await prepareRound(s, n);
        } catch {
          if (isDead()) return;
          s = alt();
        }
      }
      if (isDead()) return;
      if (!p) return setPhase("error");
      setPrep(p);
      if (p.kind === "yt") {
        useSongOffset(p.song.yt);
        setOff(getOffset());
        setPhase("listen");
        const r = await listen({ vid: p.song.yt, lines: p.lines, i: p.win.start, dead: isDead, onLine: setKaraoke });
        if (isDead()) return;
        if (!r.ok) setMusic(false);
      } else if (p.previewUrl && audio.current) {
        audio.current.src = p.previewUrl;
        audio.current.play().catch(() => {});
      }
      setPhase("guess");
      setTimeout(() => input.current?.focus(), 50);
    })();
    return () => {
      dead.current = true;
      stopAll();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit(skip = false) {
    if (phase !== "guess" || !prep) return;
    const target = prep.win.target;
    const g = !skip && isCorrect(answer, target);
    const words = answer.trim().split(/\s+/).filter(Boolean);
    setChecks(skip ? target.map(() => false) : compareWords(answer, target));
    setGiven(words);
    setPhase("reveal");
    audio.current?.pause();
    // Suspense : roulement de tambour, puis les mots tombent un par un
    sfx.roll(900);
    setFocus(0);
    await sleep(950);
    const res = skip ? target.map(() => false) : compareWords(answer, target);
    for (let k = 0; k < target.length; k++) {
      if (isDead()) return;
      setFocus(k);
      await sleep(380);
      setRevealed(k + 1);
      res[k] ? sfx.right() : sfx.wrong();
      if (res[k]) burst("word", { x: 0.5, y: 0.55 });
      await sleep(260);
    }
    setFocus(-1);
    await sleep(350);
    if (isDead()) return;
    setGood(g);
    if (g) {
      sfx.ding();
      burst("points");
    }
    setPhase("done");
    // La chanson continue : on peut chanter jusqu'au bout, « Suite → » coupe quand on veut
    if (prep.kind === "yt" && music) {
      setSingLine(prep.win.start);
      void singAlong(prep.lines, prep.win.start, isDead, setSingLine).then(() => {
        if (!isDead()) setEnded(true);
      });
    } else if (audio.current?.src) {
      audio.current.onended = () => !isDead() && setEnded(true);
      audio.current.play().catch(() => setEnded(true));
    } else setEnded(true);
  }

  const ctx = prep && prep.win.start > 0 ? prep.lines[prep.win.start - 1].text : "";
  const comm = prep ? communityEntry(prep.song.yt) : undefined;
  const live = prep ? prep.kind === "yt" && music : false;

  return (
    <motion.div className="round" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -24 }}>
      <div className="round-head">
        <span className="badge">{label}</span>
        <span className="muted">
          {prep ? `${prep.song.title} — ${prep.song.artist}` : `${song.title} — ${song.artist}`} · {t.words(n)}
        </span>
      </div>

      <div className="stagebox">
        {phase === "loading" && (
          <motion.p className="center" animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.4 }}>
            {t.loading}
          </motion.p>
        )}
        {phase === "error" && (
          <>
            <p className="center">{t.net}</p>
            <button onClick={() => onDone({ good: false, joker: false })}>{t.next}</button>
          </>
        )}
        {phase === "listen" && (
          <>
            <p className="center muted">{t.listen}</p>
            <AnimatePresence mode="wait">
              <motion.p
                key={karaoke}
                className="karaoke"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.2 }}
              >
                {karaoke || "🎵"}
              </motion.p>
            </AnimatePresence>
            {yt.needPlay && (
              <button className="center-btn" onClick={manualPlay}>
                {t.play}
              </button>
            )}
          </>
        )}
        {prep && (phase === "guess" || phase === "reveal" || phase === "done") && (
          <>
            <GapLines
              win={prep.win}
              context={ctx}
              revealed={revealed}
              checks={checks}
              given={given}
              initials={joker}
              focus={focus}
              singing={singLine >= prep.win.start && singLine <= prep.win.end ? singLine - prep.win.start : undefined}
            />
            {singLine > prep.win.end && (
              <div className="singalong">
                <AnimatePresence mode="popLayout">
                  <motion.p
                    key={singLine}
                    className="karaoke now"
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -30 }}
                    transition={{ duration: 0.3 }}
                  >
                    {prep.lines[singLine].text || "🎵 …"}
                  </motion.p>
                </AnimatePresence>
                {prep.lines[singLine + 1] && <p className="karaoke next">{prep.lines[singLine + 1].text || "🎵"}</p>}
              </div>
            )}
            {live && phase === "guess" && (
              <button
                className="sec replay"
                disabled={replaying}
                title={t.replay}
                aria-label={t.replay}
                onClick={async () => {
                  setReplaying(true);
                  await replay(prep.lines, prep.win.start, isDead);
                  if (!isDead()) {
                    setReplaying(false);
                    input.current?.focus();
                  }
                }}
              >
                🔁
              </button>
            )}
          </>
        )}
      </div>

      {phase === "guess" && (
        <motion.form
          className="answer"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <input
            ref={input}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder={t.ph}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="done"
          />
          <div className="row">
            <button type="submit" className="gold" onClick={() => sfx.click()}>
              {t.block}
            </button>
            <button type="button" className="sec" onClick={() => void submit(true)}>
              {t.skip}
            </button>
            {allowJoker && !joker && (
              <button type="button" className="sec" onClick={() => setJoker(true)}>
                {t.joker}
              </button>
            )}
          </div>
        </motion.form>
      )}

      {(phase === "reveal" || phase === "done") && good !== null && (
        <motion.div className={`verdict ${good ? "ok" : "ko"}`} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 14 }}>
          {good ? t.right : t.wrong}
        </motion.div>
      )}
      {phase === "done" && (
        <motion.button
          className={`gold${ended ? " pulse" : ""}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onClick={() => {
            audio.current?.pause();
            onDone({ good: !!good, joker });
          }}
        >
          {t.next}
        </motion.button>
      )}

      <audio ref={audio} className="hidden" />
      {live && communityEnabled && prep && (phase === "guess" || phase === "done") && (
        <button
          className="sec flag"
          disabled={flagged}
          onClick={async () => {
            if (await flagSong(prep.song, getOffset())) setFlagged(true);
          }}
        >
          {flagged ? t.flagged : t.flag}
        </button>
      )}
      <details className="dbg">
        <summary>{t.sync}</summary>
        <small>
          {offset > 0 ? "+" : ""}
          {offset.toFixed(1)} s
          {comm?.votes ? ` · ${t.community(comm.median_offset ?? 0, comm.votes)}` : ""}
        </small>
        <div className="row">
          {[-0.5, -0.1, 0.1, 0.5].map((d) => (
            <button
              key={d}
              className="sec"
              onClick={() => {
                setOffset(getOffset() + d);
                setOff(getOffset());
              }}
            >
              {d}
            </button>
          ))}
          <button
            className="sec"
            title={t.syncReset}
            onClick={() => {
              setOffset(null);
              setOff(getOffset());
            }}
          >
            ↺
          </button>
        </div>
      </details>
    </motion.div>
  );
}
