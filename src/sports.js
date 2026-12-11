import { fetchJson } from "./lib/http.js";
import { norm, dateISOInRome } from "./lib/text.js";
import { getTvGuide } from "./tvguide.js";

const F1_LABELS = {
  "practice 1": "Prove libere 1",
  "practice 2": "Prove libere 2",
  "practice 3": "Prove libere 3",
  qualifying: "Qualifiche",
  "sprint qualifying": "Qualifiche sprint",
  "sprint shootout": "Qualifiche sprint",
  sprint: "Sprint",
  race: "Gara",
};

function f1Label(name = "") {
  return F1_LABELS[name.trim().toLowerCase()] || name;
}

async function getF1(dateISO) {
  // OpenF1 (gratis, nessuna chiave): scarico 3 giorni intorno alla data
  const from = new Date(`${dateISO}T00:00:00Z`);
  from.setUTCDate(from.getUTCDate() - 1);
  const to = new Date(`${dateISO}T23:59:59Z`);
  to.setUTCDate(to.getUTCDate() + 1);
  const url = `https://api.openf1.org/v1/sessions?date_start>=${from
    .toISOString()
    .slice(0, 19)}&date_start<=${to.toISOString().slice(0, 19)}`;
  let rows;
  try {
    rows = await fetchJson(url, { timeout: 15000, retries: 1 });
  } catch {
    // 404 = nessuna sessione in quella finestra (o API giù): non blocca lo sport.
    return [];
  }
  if (!Array.isArray(rows)) return [];
  const seen = new Set();
  return rows
    .filter((s) => s && !s.is_cancelled && s.date_start)
    .filter((s) => dateISOInRome(new Date(s.date_start)) === dateISO)
    .map((s) => ({
      time: new Date(s.date_start).toISOString(),
      session: f1Label(s.session_name || ""),
      circuit: s.circuit_short_name || "",
      country: s.country_name || "",
      location: s.location || "",
    }))
    .filter((s) => {
      const key = `${s.time}|${s.session}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.time.localeCompare(b.time));
}

async function getFootball(config, dateISO) {
  const key = process.env.FOOTBALL_API_KEY;
  if (!key) return { fixtures: [], error: null, configured: false };
  const cfg = config?.sports?.football || {};
  const teams = (cfg.teams || []).map(norm).filter(Boolean);
  const italian = (cfg.italianTeams || []).map(norm).filter(Boolean);
  const european = (cfg.europeanLeagues || []).map(norm).filter(Boolean);
  try {
    const json = await fetchJson(
      `https://v3.football.api-sports.io/fixtures?date=${dateISO}&timezone=Europe/Rome`,
      { timeout: 20000, retries: 1, headers: { "x-apisports-key": key } }
    );
    if (json?.errors && Object.keys(json.errors).length) {
      throw new Error(Object.values(json.errors).join("; "));
    }
    const fixtures = json?.response || [];
    const wanted = fixtures
      .filter((f) => {
        const home = norm(f?.teams?.home?.name || "");
        const away = norm(f?.teams?.away?.name || "");
        const league = norm(f?.league?.name || "");
        // Squadre seguite (Monza, Reggina): sempre.
        if (teams.some((t) => home.includes(t) || away.includes(t))) return true;
        // Coppe europee: solo se gioca una squadra italiana.
        const isEuropean = european.some((l) => league.includes(l));
        return isEuropean && italian.some((t) => home.includes(t) || away.includes(t));
      })
      .map((f) => ({
        time: f?.fixture?.date || "",
        event: `${f?.teams?.home?.name} – ${f?.teams?.away?.name}`,
        league: f?.league?.name || "",
        round: f?.league?.round || "",
        venue: f?.fixture?.venue?.name || "",
        home: f?.teams?.home?.name || "",
        away: f?.teams?.away?.name || "",
        channel: "",
        certainty: "",
      }))
      .sort((a, b) => String(a.time).localeCompare(String(b.time)));
    return { fixtures: wanted, error: null, configured: true };
  } catch (err) {
    // api-football non blocca l'edizione: le partite restano quelle delle notizie.
    return { fixtures: [], error: String(err?.message || err).slice(0, 160), configured: true };
  }
}

export async function getSports(config, dateISO) {
  const footballEnabled = config?.sports?.football?.enabled !== false;
  const f1Enabled = config?.sports?.f1?.enabled !== false;
  const [football, f1, guide] = await Promise.all([
    footballEnabled ? getFootball(config, dateISO) : Promise.resolve({ fixtures: [], error: null }),
    getF1(dateISO),
    getTvGuide(dateISO),
  ]);
  return {
    football: football.fixtures,
    footballError: football.error,
    f1,
    motogp: [],
    // Palinsesto TV del giorno (CampioneIT + CronacaPop): canali specifici
    // come Sky Sport Uno/Arena/Mix/Calcio e NOW.
    guide: guide.entries,
    guideError: guide.error,
    guideSources: guide.sources,
  };
}
