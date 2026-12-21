import { useEffect, useRef, useSyncExternalStore } from "react";
import { useLang } from "../../ctx";
import { setHost, ytStore } from "../../media/youtube";

/**
 * Cadre du lecteur YouTube, monté une seule fois pour toute l'appli.
 * Pendant une pub, deux bandes bloquent les clics partout sauf sur le bouton « Ignorer » (en bas à droite).
 */
export function YTBox() {
  const { t } = useLang();
  const ref = useRef<HTMLDivElement>(null);
  const v = useSyncExternalStore(ytStore.subscribe, ytStore.get);
  useEffect(() => {
    setHost(ref.current);
    return () => setHost(null);
  }, []);
  return (
    <>
      <div className={`ytbox${v.visible ? "" : " off"}${v.veil ? " veil" : ""}${v.ad ? " ad" : ""}`}>
        <div ref={ref} className="ythost" />
        <div className="ytm a" />
        <div className="ytm b" />
      </div>
      {v.ad && <p className="adhint">{t.adhint}</p>}
    </>
  );
}
