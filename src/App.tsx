import { AnimatePresence, MotionConfig } from "motion/react";
import { useCallback, useEffect, useMemo, useReducer, useState, useSyncExternalStore } from "react";
import { LangContext } from "./ctx";
import { drawThemes, randomSongs, twoSongs } from "./game/themes";
import { initial, reducer } from "./game/machine";
import { THEME_VALUES, finalist, wordsForValue } from "./game/rules";
import { DICTS } from "./i18n";
import { CATEGORIES } from "./data/songs";
import { isMuted, setMuted, initAudio } from "./media/sfx";
import { stopAll } from "./media/youtube";
import { isSongBanned, loadCommunity, communityStore } from "./media/community";
import { playableCategories } from "./game/sync";
import type { Lang, Song } from "./types";
import { YTBox } from "./ui/components/YTBox";
import { Board } from "./ui/screens/Board";
import { Final } from "./ui/screens/Final";
import { Home } from "./ui/screens/Home";
import { Intro } from "./ui/screens/Intro";
import { Over } from "./ui/screens/Over";
import { RoundScreen } from "./ui/screens/RoundScreen";

function readLang(): Lang {
  try {
    return localStorage.dtl_lang === "en" ? "en" : "fr";
  } catch {
    return "fr";
  }
}

export default function App() {
  const [lang, setLangState] = useState<Lang>(readLang);
  const [s, dispatch] = useReducer(reducer, initial);
  const [mute, setMute] = useState(isMuted());
  const [menu, setMenu] = useState(false);
  const t = DICTS[lang];
  const community = useSyncExternalStore(communityStore.subscribe, communityStore.get);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const cats = useMemo(() => playableCategories(CATEGORIES, isSongBanned), [community]);

  useEffect(() => void loadCommunity(), []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.title;
  }, [lang, t]);

  const setLang = (l: Lang) => {
    setLangState(l);
    try {
      localStorage.dtl_lang = l;
    } catch {
      /* ignore */
    }
  };
  const used = new Set(s.used);
  const quit = () => {
    stopAll();
    dispatch({ type: "QUIT" });
    setMenu(false);
  };
  const onIntroDone = useCallback(() => dispatch({ type: "INTRO_DONE" }), []);
  const inGame = s.stage !== "home";
  const fin = finalist(s.scores);

  return (
    <LangContext.Provider value={{ lang, t }}>
      <MotionConfig reducedMotion="user">
        <div className="app">
          <div className="topbar">
            <button className="sec icon" aria-label="Menu" onClick={() => setMenu((m) => !m)}>
              ☰
            </button>
            {menu && (
              <div className="menu">
                <button
                  className="sec"
                  title={t.mute}
                  onClick={() => {
                    initAudio();
                    setMuted(!mute);
                    setMute(!mute);
                  }}
                >
                  {mute ? "🔇" : "🔊"} {t.mute}
                </button>
                {inGame && (
                  <button className="sec" onClick={quit}>
                    ✕ {t.quit}
                  </button>
                )}
              </div>
            )}
          </div>

          <YTBox />

          <AnimatePresence mode="wait">
            {s.stage === "home" && (
              <Home
                key="home"
                lang={lang}
                onLang={setLang}
                onStart={(players) => dispatch({ type: "START", players, themes: drawThemes(cats, lang) })}
              />
            )}
            {s.stage === "intro" && <Intro key="intro" players={s.players} onDone={onIntroDone} />}
            {(s.stage === "board" || s.stage === "pick") && (
              <Board
                key="board"
                players={s.players}
                scores={s.scores}
                turn={s.turn}
                themes={s.themes}
                done={s.done}
                picked={s.stage === "pick" ? s.themeIdx : -1}
                choices={s.choices}
                onTheme={(idx) => dispatch({ type: "PICK_THEME", idx, choices: twoSongs(s.themes[idx].songs, used) })}
                onBack={() => dispatch({ type: "BACK_TO_BOARD" })}
                onSong={(song) => dispatch({ type: "PICK_SONG", song })}
              />
            )}
            {s.stage === "play" && s.song && (
              <RoundScreen
                key={"round" + s.song.yt}
                song={s.song}
                n={wordsForValue(THEME_VALUES[s.themeIdx])}
                label={`${THEME_VALUES[s.themeIdx]} ${t.pts}`}
                alt={() => twoSongs(s.themes[s.themeIdx].songs, used)[0]}
                onDone={({ good }) => dispatch({ type: "ROUND_DONE", good })}
              />
            )}
            {s.stage === "final" && (
              <Final
                key="final"
                name={s.players[fin]}
                pickTwo={(u) => randomSongs(cats, lang, new Set([...used, ...u]))}
                oneRandom={(u): Song => randomSongs(cats, lang, new Set([...used, ...u]))[0]}
                onFinish={(winnings) => dispatch({ type: "FINAL_DONE", winnings })}
              />
            )}
            {s.stage === "over" && (
              <Over
                key="over"
                players={s.players}
                scores={s.scores}
                winnings={s.winnings}
                finalist={s.players[fin]}
                onAgain={() => dispatch({ type: "START", players: s.players, themes: drawThemes(cats, lang) })}
                onMenu={quit}
              />
            )}
          </AnimatePresence>
        </div>
      </MotionConfig>
    </LangContext.Provider>
  );
}
