// Vérifie les titres de src/data/songs.ts : durée officielle (Deezer) et paroles synchronisées (LRCLIB).
// Usage : npm run curate [-- --limit 30]   (Node >= 22.6, sans dépendance)
// Option : YT_API_KEY=... pour comparer aussi la durée de la vidéo YouTube (ne jamais committer la clé).
import { readFileSync, writeFileSync } from "node:fs";

const src = readFileSync("src/data/songs.ts", "utf8");
const json = src.slice(src.indexOf("= [") + 2, src.lastIndexOf("];") + 1);
const cats: { id: string; songs: { title: string; artist: string; yt: string; dur: number; lrc?: number }[] }[] = JSON.parse(json);
const limit = +(process.argv[process.argv.indexOf("--limit") + 1] || Infinity);
const key = process.env.YT_API_KEY;
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");

async function deezer(title: string, artist: string) {
  const r = await (await fetch(`https://api.deezer.com/search?q=${encodeURIComponent(`artist:"${artist}" track:"${title}"`)}&limit=5`)).json();
  return (r.data ?? []).find((x: { artist: { name: string } }) => norm(x.artist.name) === norm(artist));
}
// Même règle que syncFits (src/game/sync.ts) : le LRC doit tenir dans la vidéo.
const lrcFits = (lrc: string, dur: number) => {
  const t = [...lrc.matchAll(/^\[(\d+):(\d+(?:\.\d+)?)\]/gm)].map((m) => +m[1] * 60 + +m[2]);
  return t.length > 0 && t[0] < dur && t[t.length - 1] <= dur + 1;
};
async function lrc(title: string, artist: string) {
  for (let k = 0; k < 4; k++) {
    const r = await (await fetch(`https://lrclib.net/api/search?track_name=${encodeURIComponent(title)}&artist_name=${encodeURIComponent(artist)}`)).json().catch(() => null);
    if (Array.isArray(r)) return r as { duration: number; syncedLyrics?: string }[];
    await new Promise((r) => setTimeout(r, 2000 * (k + 1))); // limite de débit : on patiente
  }
  throw new Error("LRCLIB ne répond pas");
}
async function ytDuration(id: string): Promise<number | null> {
  if (!key) return null;
  const r = await (await fetch(`https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${id}&key=${key}`)).json();
  const m = r.items?.[0]?.contentDetails?.duration?.match(/PT(?:(\d+)M)?(?:(\d+)S)?/);
  return m ? +(m[1] || 0) * 60 + +(m[2] || 0) : null;
}

const report: string[] = [];
let n = 0;
for (const c of cats) {
  for (const s of c.songs) {
    if (n++ >= limit) break;
    const problems: string[] = [];
    try {
      const d = await deezer(s.title, s.artist);
      if (!d) problems.push("introuvable sur Deezer");
      else if (Math.abs(d.duration - s.dur) > 15) problems.push(`durée Deezer ${d.duration}s vs vidéo ${s.dur}s (version différente ?)`);
      if (s.lrc) {
        // Version figée et calée sur l'audio : on vérifie seulement qu'elle existe toujours
        const x = await (await fetch(`https://lrclib.net/api/get/${s.lrc}`)).json();
        if (!x.syncedLyrics) problems.push(`version LRCLIB ${s.lrc} introuvable`);
      } else {
        const l = await lrc(s.title, s.artist);
        if (!l.some((x) => x.syncedLyrics && Math.abs(x.duration - s.dur) <= 3 && lrcFits(x.syncedLyrics, s.dur))) problems.push("pas de paroles synchronisées cohérentes (±3 s, LRC qui tient dans la vidéo)");
      }
      const y = await ytDuration(s.yt);
      if (y !== null && Math.abs(y - s.dur) > 1) problems.push(`durée YouTube ${y}s ≠ ${s.dur}s`);
    } catch (e) {
      problems.push("erreur réseau : " + String(e));
    }
    report.push(`${problems.length ? "✗" : "✓"} [${c.id}] ${s.title} — ${s.artist}${problems.length ? " : " + problems.join(" ; ") : ""}`);
    await new Promise((r) => setTimeout(r, 600));
  }
}
writeFileSync("curation-report.txt", report.join("\n") + "\n");
console.log(report.filter((l) => l.startsWith("✗")).join("\n") || "Tout est conforme.");
console.log(`\nRapport complet : curation-report.txt (${report.length} titres)`);
