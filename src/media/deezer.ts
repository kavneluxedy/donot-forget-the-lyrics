import { norm } from "../game/text";

interface DzTrack {
  title: string;
  title_short?: string;
  preview?: string;
  artist?: { name: string };
  album?: { cover_medium?: string };
}

/** Recherche Deezer en JSONP (l'API n'envoie pas d'en-têtes CORS). */
function deezer(q: string): Promise<{ data?: DzTrack[] }> {
  return new Promise((res, rej) => {
    const cb = "dz" + Math.random().toString(36).slice(2);
    const w = window as unknown as Record<string, unknown>;
    const sc = document.createElement("script");
    const clean = () => {
      clearTimeout(timer);
      sc.remove();
      delete w[cb];
    };
    const timer = setTimeout(() => {
      clean();
      rej(new Error("timeout"));
    }, 6000);
    w[cb] = (d: { data?: DzTrack[] }) => {
      clean();
      res(d);
    };
    sc.onerror = () => {
      clean();
      rej(new Error("réseau"));
    };
    sc.src = `https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=5&output=jsonp&callback=${cb}`;
    document.head.append(sc);
  });
}

/** Extrait de 30 s + pochette. Recherche stricte puis libre, en gardant le bon artiste (pas de reprises). */
export async function findPreview(title: string, artist: string): Promise<DzTrack | null> {
  const keep = (d: { data?: DzTrack[] }) => (d.data ?? []).filter((x) => x.preview && norm(x.artist?.name ?? "") === norm(artist));
  for (const q of [`artist:"${artist}" track:"${title}"`, `${artist} ${title}`]) {
    try {
      const r = keep(await deezer(q));
      if (r.length) return r.find((x) => norm(x.title_short || x.title) === norm(title)) || r[0];
    } catch {
      /* on retente */
    }
  }
  return null;
}
