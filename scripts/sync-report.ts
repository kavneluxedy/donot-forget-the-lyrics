// Écrit signalements-synchro.txt : titres retirés, signalés et médianes communautaires.
// Usage : SUPABASE_URL=... SUPABASE_ANON_KEY=... npm run sync-report   (Node >= 22.6)
import { writeFileSync } from "node:fs";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_ANON_KEY;
if (!url || !key) throw new Error("SUPABASE_URL et SUPABASE_ANON_KEY requis");
const THRESHOLD = 3; // identique à FLAG_THRESHOLD (src/game/sync.ts)
const get = async <T,>(q: string): Promise<T[]> => (await (await fetch(`${url}/rest/v1/${q}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })).json()) as T[];

interface Flag { song_id: string; title: string; artist: string; offset: number | null; created_at: string; resolved_at: string | null; note: string | null }
interface Sync { song_id: string; median_offset: number | null; votes: number; open_flags: number }

const flags = await get<Flag>("flag_log?select=*&order=created_at");
const sync = await get<Sync>("song_sync?select=*");
const open = new Map<string, Flag[]>();
flags.filter((f) => !f.resolved_at).forEach((f) => open.set(f.song_id, [...(open.get(f.song_id) ?? []), f]));

const fmt = (id: string, fl: Flag[]) =>
  `- ${fl[0].title} — ${fl[0].artist} [${id}] : ${fl.length} signalement(s), du ${fl[0].created_at.slice(0, 10)} au ${fl.at(-1)!.created_at.slice(0, 10)}, décalages réglés : ${fl.map((f) => f.offset ?? "?").join(", ")}`;
const banned = [...open].filter(([, f]) => f.length >= THRESHOLD);
const watched = [...open].filter(([, f]) => f.length < THRESHOLD);
const resolved = flags.filter((f) => f.resolved_at);

const out = [
  `SIGNALEMENTS DE SYNCHRO (généré le ${new Date().toISOString().slice(0, 10)})`,
  "=".repeat(60),
  "",
  `## Titres retirés du jeu (>= ${THRESHOLD} signalements) : ${banned.length}`,
  ...banned.map(([id, f]) => fmt(id, f)),
  "",
  `## Titres signalés, encore en jeu : ${watched.length}`,
  ...watched.map(([id, f]) => fmt(id, f)),
  "",
  `## Signalements résolus : ${resolved.length}`,
  ...resolved.map((f) => `- ${f.title} — ${f.artist} [${f.song_id}] résolu le ${f.resolved_at!.slice(0, 10)}${f.note ? " : " + f.note : ""}`),
  "",
  "## Médianes communautaires (|décalage| >= 0,5 s : vidéo/synchro à revoir)",
  ...sync
    .filter((s) => s.median_offset != null && Math.abs(s.median_offset) >= 0.5)
    .sort((a, b) => Math.abs(b.median_offset!) - Math.abs(a.median_offset!))
    .map((s) => `- [${s.song_id}] ${s.median_offset!.toFixed(1)} s (${s.votes} vote(s))`),
  "",
];
writeFileSync("signalements-synchro.txt", out.join("\n"));
console.log(`signalements-synchro.txt écrit : ${banned.length} retiré(s), ${watched.length} sous surveillance.`);
