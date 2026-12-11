import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fetchText, UA } from "./lib/http.js";
import { decodeEntities, norm } from "./lib/text.js";

const run = promisify(execFile);

const SOURCE_URL = "https://t.me/s/CampioneIT";
const CPOP_INDEX = "https://cpop.it/categorie/attualita";
const CPOP_BASE = "https://cpop.it";

const MONTHS = {
  gennaio: 1,
  febbraio: 2,
  marzo: 3,
  aprile: 4,
  maggio: 5,
  giugno: 6,
  luglio: 7,
  agosto: 8,
  settembre: 9,
  ottobre: 10,
  novembre: 11,
  dicembre: 12,
};

const SPORT_HEADERS = [
  ["calcio", "calcio"],
  ["basket", "basket"],
  ["tennis", "tennis"],
  ["volley", "volley"],
  ["pallanuoto", "pallanuoto"],
  ["motori", "motori"],
  ["formula 1", "f1"],
  ["f1", "f1"],
  ["motogp", "motogp"],
  ["moto gp", "motogp"],
];

const MONTH_SLUG = Object.keys(MONTHS);

// Competizioni che CronacaPop accoda all'evento (es. "Salernitana - Audace Cerignola Serie C").
const KNOWN_LEAGUES = [
  "Serie A",
  "Serie B",
  "Serie C",
  "Coppa Italia",
  "Supercoppa",
  "Champions League",
  "Europa League",
  "Conference League",
  "Bundesliga",
  "Premier League",
  "La Liga",
  "Ligue 1",
  "Eredivisie",
  "Primeira Liga",
  "EuroLeague",
  "Eurocup",
  "NBA",
  "MotoGP",
  "Moto2",
  "Moto3",
  "Formula 1",
];

/** Converte il testo HTML di un post Telegram in righe. */
function htmlToLines(html) {
  return decodeEntities(
    html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n")
      .replace(/<[^>]+>/g, "")
  )
    .replace(/\u00a0/g, " ")
    .split("\n")
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

function parseGuideDate(line = "") {
  // "Sport in TV | 10 dicembre" oppure "Sport in TV | Martedì 8 dicembre"
  const m = String(line).match(
    /Sport in TV\s*\|\s*(?:[A-Za-zÀ-ÿ]+\s+)?(\d{1,2})\s+([A-Za-zÀ-ÿ]+)/i
  );
  if (!m) return null;
  const day = Number(m[1]);
  const month = MONTHS[norm(m[2])];
  if (!day || !month) return null;
  return { day, month };
}

function targetDate(dateISO) {
  const [year, month, day] = String(dateISO).split("-").map(Number);
  return { year, month, day };
}

function sameDay(parsed, target) {
  return Boolean(parsed) && parsed.day === target.day && parsed.month === target.month;
}

function sportForHeader(line) {
  const n = norm(line);
  if (!n || n.length > 40) return null;
  for (const [needle, sport] of SPORT_HEADERS) {
    if (n === needle || n.startsWith(`${needle} `) || n.endsWith(` ${needle}`)) return sport;
  }
  return null;
}

function parseEntry(line, sport) {
  const body = line.replace(/^[•·▪]\s*/, "").trim();
  const parts = body.split(/\s+—\s+/);
  if (parts.length < 2) return null;
  const time = parts[0].trim();
  if (!/^\d{1,2}:\d{2}$/.test(time)) return null;
  const middle = parts[1].trim();
  const channel = parts.slice(2).join(" — ").trim();
  if (!middle) return null;

  let event = middle;
  let league = "";
  const comma = middle.lastIndexOf(",");
  if (comma > 0) {
    event = middle.slice(0, comma).trim();
    league = middle.slice(comma + 1).trim();
  } else {
    const pipe = middle.lastIndexOf(" | ");
    if (pipe > 0) {
      event = middle.slice(0, pipe).trim();
      league = middle.slice(pipe + 3).trim();
    }
  }

  // Alcuni post scrivono "F1, Prove libere 1": scambio evento/competizione
  // quando la sessione è finita nella colonna sbagliata.
  const sessionHint = /prove libere|qualifiche|sprint|gara|warm.?up/i;
  if (sessionHint.test(league) && !sessionHint.test(event)) {
    [event, league] = [league, event];
  }

  return { time, event, league, channel, sport };
}

/** Estrae le righe di palinsesto da un post "Sport in TV". */
export function parseSchedule(lines) {
  const entries = [];
  let sport = "";
  for (const line of lines) {
    const header = sportForHeader(line);
    if (header) {
      sport = header;
      continue;
    }
    if (!/^([•·▪]|\d{1,2}:\d{2}\s+—)/.test(line)) continue;
    const entry = parseEntry(line, sport);
    if (entry) entries.push(entry);
  }
  // Dedupe: stesso orario + evento (il canale può arrivare da un post corretto).
  const seen = new Set();
  return entries.filter((e) => {
    const key = `${e.time}|${norm(e.event)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Estrae i post "Sport in TV" del giorno richiesto dalla pagina pubblica. */
export function parseCampionePage(html, dateISO) {
  const target = targetDate(dateISO);
  const blocks = String(html).split(/class="tgme_widget_message_wrap/);
  const entries = [];
  let dateLine = "";
  for (const block of blocks) {
    const m = block.match(/class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/);
    if (!m) continue;
    const lines = htmlToLines(m[1]);
    if (!lines.length) continue;
    const first = lines.find((l) => /Sport in TV/i.test(l));
    if (!first) continue;
    if (!sameDay(parseGuideDate(first), target)) continue;
    dateLine = first;
    entries.push(...parseSchedule(lines));
  }
  return { entries, dateLine };
}

/** Scarica il palinsesto TV di CampioneIT per la data indicata. */
export async function getCampioneTv(dateISO) {
  try {
    const html = await fetchText(SOURCE_URL, {
      timeout: 15000,
      retries: 1,
      accept: "text/html",
    });
    const parsed = parseCampionePage(html, dateISO);
    return { ...parsed, error: null, url: SOURCE_URL };
  } catch (err) {
    return { entries: [], dateLine: "", error: String(err?.message || err).slice(0, 160), url: SOURCE_URL };
  }
}

// ---------------------------------------------------------------------------
// CronacaPop: seconda fonte per i canali (CampioneIT a volte pubblica il
// palinsesto senza emittente, o lo pubblica dopo le 08:00 di Roma).
// L'articolo ha un JSON-LD con l'"articleBody" in righe "Canale — ore HH:MM — Evento".
// ---------------------------------------------------------------------------

function cpopSlugNeedle(dateISO) {
  const [year, month, day] = String(dateISO).split("-").map(Number);
  return `-${day}-${MONTH_SLUG[month - 1]}-${year}-`;
}

/** Trova il link dell'articolo "Sport in TV oggi" del giorno. */
export function findCpopUrl(html, dateISO) {
  const needle = cpopSlugNeedle(dateISO);
  const hrefs = [...String(html).matchAll(/href="([^"]*\/notizie\/sport-in-tv-oggi-[^"]+)"/gi)]
    .map((m) => m[1]);
  const hit = hrefs.find((h) => h.includes(needle));
  if (!hit) return "";
  return hit.startsWith("http") ? hit : `${CPOP_BASE}${hit.startsWith("/") ? "" : "/"}${hit}`;
}

function cpopSport(label = "") {
  const n = norm(label);
  if (!n) return "";
  if (n === "calcio") return "calcio";
  if (n === "basket") return "basket";
  if (n === "tennis") return "tennis";
  if (n === "volley") return "volley";
  if (n === "pallanuoto") return "pallanuoto";
  if (n === "motogp") return "motogp";
  if (n === "formula 1" || n === "f1") return "f1";
  if (n === "motori") return "motori";
  return "altri";
}

function splitLeague(event) {
  const lower = event.toLowerCase();
  for (const league of KNOWN_LEAGUES) {
    const l = league.toLowerCase();
    if (lower.endsWith(` ${l}`)) {
      return { event: event.slice(0, event.length - league.length - 1).trim(), league };
    }
  }
  return { event, league: "" };
}

/** Estrae le righe di palinsesto dall'articleBody JSON-LD di CronacaPop. */
export function parseCpopBody(body) {
  const entries = [];
  let sport = "";
  for (const raw of String(body || "").split("\n")) {
    const line = raw.replace(/\s+/g, " ").trim();
    if (!line) continue;
    const header = line.match(/^(.+?)\s+in TV oggi\b/i);
    if (header) {
      sport = cpopSport(header[1]);
      continue;
    }
    const m = line.match(/^(.+?)\s*—\s*ore\s*(\d{1,2}):(\d{2})\s*—\s*(.+)$/);
    if (!m) continue;
    const channel = m[1].trim();
    const time = `${m[2].padStart(2, "0")}:${m[3]}`;
    const cleaned = m[4]
      .replace(/[,\s]*in diretta\s*$/i, "")
      .replace(/[,\s]+$/, "")
      .trim();
    if (!cleaned) continue;
    const { event, league } = splitLeague(cleaned);
    entries.push({ time, event, league, channel, sport });
  }
  const seen = new Set();
  return entries.filter((e) => {
    const key = `${e.time}|${norm(e.event)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function titleMatchesDate(title, dateISO) {
  const [year, month, day] = String(dateISO).split("-").map(Number);
  const n = norm(title);
  return n.includes(`${day} ${MONTH_SLUG[month - 1]} ${year}`);
}

/** Estrae l'articolo Sport in TV di CronacaPop (solo se è del giorno giusto). */
export function parseCpopArticle(html, dateISO) {
  const blocks = [...String(html).matchAll(
    /<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi
  )].map((m) => m[1]);
  for (const raw of blocks) {
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      continue;
    }
    const items = Array.isArray(data) ? data : [data];
    for (const item of items) {
      if (!item || item["@type"] !== "NewsArticle") continue;
      if (!String(item.articleBody || "").trim()) continue;
      const headline = item.headline || item.name || "";
      if (!/sport in tv/i.test(headline)) continue;
      const byTitle = titleMatchesDate(headline, dateISO);
      const published = String(item.datePublished || "").slice(0, 10);
      if (published && published !== dateISO && !byTitle) continue;
      if (!published && !byTitle) continue;
      return {
        entries: parseCpopBody(item.articleBody),
        title: headline,
        date: published,
      };
    }
  }
  return { entries: [], title: "", date: "" };
}

/**
 * Alcune CDN (CronacaPop) rispondono 403 al TLS fingerprint di Node/undici
 * ma servono la pagina a curl. Teniamo Node come prima scelta e curl come
 * riserva solo per questa fonte, senza cambiare le altre.
 */
async function fetchCpop(url) {
  try {
    return await fetchText(url, { timeout: 15000, retries: 1, accept: "text/html" });
  } catch (err) {
    if (process.platform === "win32") throw err;
    try {
      const { stdout } = await run(
        "curl",
        [
          "-sSfL",
          "--max-time",
          "20",
          "-A",
          UA,
          "-H",
          "Accept-Language: it-IT,it;q=0.9",
          url,
        ],
        { timeout: 25000, maxBuffer: 8 * 1024 * 1024 }
      );
      if (!stdout || stdout.length < 500) throw err;
      return stdout;
    } catch {
      throw err;
    }
  }
}

/** Scarica il palinsesto TV di CronacaPop per la data indicata. */
export async function getCpopTv(dateISO) {
  try {
    const index = await fetchCpop(CPOP_INDEX);
    let url = findCpopUrl(index, dateISO);
    if (!url) {
      // La categoria a volte è in cache: la home pubblica lo stesso link.
      const home = await fetchCpop(CPOP_BASE);
      url = findCpopUrl(home, dateISO);
    }
    if (!url) {
      return { entries: [], error: "articolo di oggi non trovato", url: CPOP_INDEX };
    }
    const html = await fetchCpop(url);
    const parsed = parseCpopArticle(html, dateISO);
    return {
      entries: parsed.entries,
      title: parsed.title,
      error: parsed.entries.length ? null : "nessun evento nel JSON-LD",
      url,
    };
  } catch (err) {
    return { entries: [], error: String(err?.message || err).slice(0, 160), url: CPOP_INDEX };
  }
}

function clockMinutes(value) {
  const m = String(value || "").match(/(\d{1,2}):(\d{2})/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

function eventTokens(value) {
  return norm(value).split(" ").filter((w) => w.length >= 3);
}

function sameEvent(a, b) {
  const ta = eventTokens(a);
  const tb = eventTokens(b);
  if (!ta.length || !tb.length) return false;
  const common = ta.filter((w) => tb.includes(w)).length;
  return common / Math.min(ta.length, tb.length) >= 0.6;
}

function closeTime(a, b) {
  const x = clockMinutes(a);
  const y = clockMinutes(b);
  return x != null && y != null && Math.abs(x - y) <= 45;
}

/**
 * Unisce i due palinsesti: CampioneIT ha la precedenza, CronacaPop completa
 * gli eventi a cui manca il canale. Ogni voce ricorda la propria fonte.
 */
export function mergeGuideEntries(campione = [], cpop = []) {
  const out = campione.map((e) => ({
    ...e,
    source: e.source || "CampioneIT",
    certainty: e.channel ? "alta" : "",
  }));
  for (const e of cpop) {
    const idx = out.findIndex(
      (o) => sameEvent(o.event, e.event) && closeTime(o.time, e.time)
    );
    if (idx === -1) {
      out.push({ ...e, source: "CronacaPop", certainty: e.channel ? "media" : "" });
      continue;
    }
    const current = out[idx];
    if (!current.channel && e.channel) {
      current.channel = e.channel;
      current.source = "CronacaPop";
      current.certainty = "media";
      if (!current.league) current.league = e.league || "";
    }
  }
  return out;
}

/** Palinsesto TV del giorno: CampioneIT + CronacaPop, uniti e deduplicati. */
export async function getTvGuide(dateISO) {
  const [campione, cpop] = await Promise.all([
    getCampioneTv(dateISO),
    getCpopTv(dateISO),
  ]);
  const entries = mergeGuideEntries(campione.entries, cpop.entries);
  const errors = [campione.error, cpop.error].filter(Boolean);
  return {
    entries,
    dateLine: campione.dateLine || "",
    errors,
    error: errors.length ? errors.join(" · ") : null,
    sources: {
      campione: campione.entries.length,
      cpop: cpop.entries.length,
    },
    url: cpop.url || SOURCE_URL,
  };
}
