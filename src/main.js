import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";

import { collectNews } from "./collect.js";
import { getMarkets } from "./markets.js";
import { getSports } from "./sports.js";
import { getWeather } from "./weather.js";
import { buildHighlights } from "./summarize.js";
import {
  renderEdition,
  renderArchive,
  MANIFEST,
  SERVICE_WORKER,
  ROBOTS,
  ICON_SVG,
} from "./render.js";
import { buildMessage, sendTelegram } from "./notify.js";
import { dateISOInRome, dateLongIt, dateShortIt, shortHash, norm } from "./lib/text.js";
import { isLLMEnabled, providerInfo } from "./lib/llm.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT, "data");
const PUBLIC_DIR = path.join(ROOT, "public");
const SEEN_PATH = path.join(DATA_DIR, "seen.json");

const args = new Set(process.argv.slice(2));
const noLLM = args.has("--no-llm");
const noNotify = args.has("--no-notify");

function loadEnv() {
  const file = path.join(ROOT, ".env");
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    const value = m[2].trim().replace(/^["']|["']$/g, "");
    if (value && !process.env[m[1]]) process.env[m[1]] = value;
  }
}

function resolveSiteUrl(config) {
  const raw = process.env.SITE_URL || config.settings?.siteUrl || "";
  if (raw) return raw.endsWith("/") ? raw : `${raw}/`;
  const repo = process.env.GITHUB_REPOSITORY || "";
  if (!repo.includes("/")) return "";
  const [owner, name] = repo.split("/");
  if (name.toLowerCase() === `${owner.toLowerCase()}.github.io`) return `https://${owner}.github.io/`;
  return `https://${owner}.github.io/${name}/`;
}

function loadSeen() {
  try {
    return JSON.parse(fs.readFileSync(SEEN_PATH, "utf8"));
  } catch {
    return {};
  }
}

function seenFromPreviousDays(seen, date, days) {
  const set = new Set();
  const cutoff = new Date(`${date}T00:00:00Z`);
  cutoff.setUTCDate(cutoff.getUTCDate() - days);
  for (const [d, hashes] of Object.entries(seen)) {
    if (d === date) continue;
    if (new Date(`${d}T00:00:00Z`) < cutoff) continue;
    for (const h of hashes || []) set.add(h);
  }
  return set;
}

function removeSeen(sections, seenSet) {
  for (const sec of sections) {
    sec.items = sec.items.filter((it) => !seenSet.has(shortHash(norm(it.title))));
  }
}

function saveSeen(seen, data, days) {
  seen[data.date] = [
    ...new Set(data.sections.flatMap((s) => s.items.map((it) => shortHash(norm(it.title))))),
  ];
  const cutoff = new Date(`${data.date}T00:00:00Z`);
  cutoff.setUTCDate(cutoff.getUTCDate() - Math.max(days * 2, 30));
  for (const d of Object.keys(seen)) {
    if (new Date(`${d}T00:00:00Z`) < cutoff) delete seen[d];
  }
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(SEEN_PATH, JSON.stringify(seen, null, 2));
}

function readEditions() {
  if (!fs.existsSync(DATA_DIR)) return [];
  return fs
    .readdirSync(DATA_DIR)
    .filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
    .map((f) => {
      try {
        return JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), "utf8"));
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

function writePublic(editions, siteUrl, utilityLinks = []) {
  fs.rmSync(PUBLIC_DIR, { recursive: true, force: true });
  fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  const withLinks = (ed) => (ed.utilityLinks?.length ? ed : { ...ed, utilityLinks });
  editions.forEach((ed, i) => {
    const editionNumber = editions.length - i;
    fs.writeFileSync(
      path.join(PUBLIC_DIR, `${ed.date}.html`),
      renderEdition(withLinks(ed), { siteUrl, editionNumber })
    );
  });
  const latest = editions[0];
  if (latest) {
    fs.writeFileSync(
      path.join(PUBLIC_DIR, "index.html"),
      renderEdition(withLinks(latest), { siteUrl, editionNumber: editions.length })
    );
  }
  fs.writeFileSync(path.join(PUBLIC_DIR, "archivio.html"), renderArchive(editions, { siteUrl }));
  fs.writeFileSync(path.join(PUBLIC_DIR, "manifest.webmanifest"), MANIFEST);
  fs.writeFileSync(path.join(PUBLIC_DIR, "sw.js"), SERVICE_WORKER);
  fs.writeFileSync(path.join(PUBLIC_DIR, "robots.txt"), ROBOTS);
  fs.writeFileSync(path.join(PUBLIC_DIR, "icon.svg"), ICON_SVG);
}

async function main() {
  loadEnv();
  const now = new Date();
  const date = dateISOInRome(now);
  const dateLong = dateLongIt(now);
  const started = Date.now();

  const configPath = path.join(ROOT, "config", "config.yml");
  const config = YAML.parse(fs.readFileSync(configPath, "utf8"));
  const interests = fs.readFileSync(path.join(ROOT, "config", "interests.md"), "utf8");
  const siteUrl = resolveSiteUrl(config);
  const userName = config.settings?.userName || "Simone";

  const llm = isLLMEnabled() ? providerInfo() : null;
  console.log(`\n🗞  Giornale personale — ${dateLong} (${date})`);
  console.log(`   IA: ${llm && !noLLM ? `${llm.name}/${llm.model}` : "disattivata"}`);
  console.log(`   Fonti: ${(config.sources || []).length}\n`);

  console.log("→ Raccolta notizie");
  const [news, markets, sports, weather] = await Promise.all([
    collectNews(config, now, (line) => console.log(line)),
    getMarkets(config).catch(() => ({ crypto: [], etfs: [], drivers: { crypto: "", etf: "", perSymbol: {} } })),
    getSports(config, date).catch(() => ({ football: [], f1: [], motogp: [], guide: [] })),
    getWeather(config.weather).catch(() => null),
  ]);

  console.log(
    `\n→ ${news.stats.fetched} notizie lette, ${news.stats.assigned} assegnate · ` +
      `${news.stats.sourcesOk}/${news.stats.sourcesTotal} fonti OK`
  );

  if (sports.footballError) {
    console.log(`   ✗ Partite (api-football): ${sports.footballError}`);
  }
  if (sports.guide?.length) {
    const s = sports.guideSources || {};
    const warning = sports.guideError ? ` · avviso: ${sports.guideError}` : "";
    console.log(
      `   ✓ Palinsesto TV: ${sports.guide.length} eventi (CampioneIT ${s.campione ?? 0}, CronacaPop ${s.cpop ?? 0})${warning}`
    );
  } else if (sports.guideError) {
    console.log(`   ✗ Palinsesto TV: ${sports.guideError}`);
  }

  const seenSet = seenFromPreviousDays(loadSeen(), date, config.settings?.dedupeDays || 7);
  removeSeen(news.sections, seenSet);
  for (const sec of news.sections) {
    sec.items = sec.items.slice(0, sec.pool || config.settings?.poolPerSection || 10);
  }

  console.log("→ Elaborazione editoriale");
  const highlights = await buildHighlights({
    config,
    interests,
    news,
    sports,
    markets,
    dateLong,
    useLLM: !noLLM,
    log: (line) => console.log(line),
  });
  if (highlights.llm) {
    console.log(
      `   IA: ${highlights.llm.provider}/${highlights.llm.model} — ${highlights.llm.calls} chiamate, ` +
        `${highlights.llm.errors.length} errori`
    );
  }

  const sections = highlights.sections.map((s) => ({
    id: s.id,
    label: s.label,
    icon: s.icon,
    items: s.items.map((it) => ({
      title: it.title,
      url: it.url,
      source: it.source,
      time: it.time || null,
      summary: it.summary || "",
      why: it.why || "",
    })),
    briefs: (s.briefs || []).map((it) => ({
      title: it.title,
      url: it.url,
      source: it.source,
      time: it.time || null,
    })),
  }));

  const warnings = [...highlights.warnings];
  if (news.stats.sourcesFail) warnings.push(`${news.stats.sourcesFail} fonti non raggiungibili.`);
  if (!news.stats.assigned) warnings.push("Nessuna notizia raccolta: controlla la connessione o le fonti.");

  const data = {
    date,
    dateLong,
    dateShort: dateShortIt(now),
    generatedAt: now.toISOString(),
    weather,
    markets,
    tv: highlights.tv,
    lead: highlights.lead || null,
    tl_dr: highlights.tl_dr,
    sections,
    utilityLinks: config.utilityLinks || [],
    drivers: highlights.drivers,
    llm: highlights.llm,
    warnings,
    stats: news.stats,
  };

  const count = sections.reduce((n, s) => n + s.items.length, 0);
  console.log(`\n→ Edizione pronta: ${count} voci`);

  // Manda Telegram PRIMA di scrivere i file: se l'invio fallisce il workflow
  // esce con errore e il prossimo cron riprova (nessun data/YYYY-MM-DD.json =
  // nessun "già fatto"). Se l'invio riesce ma la scrittura fallisce, al retry
  // può arrivare un doppio messaggio: meglio un doppio che nessuna notifica.
  if (!noNotify && process.env.TELEGRAM_TOKEN && process.env.TELEGRAM_CHAT_ID) {
    const html = buildMessage(data, { siteUrl, userName });
    await sendTelegram({
      token: process.env.TELEGRAM_TOKEN,
      chatId: process.env.TELEGRAM_CHAT_ID,
      html,
    });
    console.log(`→ Telegram: inviato (${html.length} caratteri)`);
  } else {
    console.log("→ Telegram: saltato (token mancante o --no-notify)");
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(path.join(DATA_DIR, `${date}.json`), JSON.stringify(data, null, 2));
  saveSeen(loadSeen(), data, config.settings?.dedupeDays || 7);

  const editions = readEditions();
  writePublic(editions, siteUrl, config.utilityLinks || []);
  console.log(`   Archivio: ${editions.length} giorni`);
  console.log(`   ${path.relative(ROOT, PUBLIC_DIR)}/index.html`);
  if (warnings.length) console.log(`   ⚠ ${warnings.join(" | ")}`);

  console.log(`\n✓ Completato in ${((Date.now() - started) / 1000).toFixed(1)}s\n`);
}

main().catch((err) => {
  console.error("\n✗ Errore fatale:", err);
  process.exit(1);
});
