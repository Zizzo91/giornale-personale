import { pool, fetchText } from "./lib/http.js";
import { rssItems, bingItems } from "./lib/feed.js";
import { normalizeUrl, norm } from "./lib/text.js";

const BING = "https://www.bing.com/news/search";

async function fetchSource(src) {
  if (src.type === "bing") {
    const url = `${BING}?q=${encodeURIComponent(src.q || "")}&format=RSS&setlang=it&cc=IT`;
    const xml = await fetchText(url, { timeout: 20000 });
    return bingItems(xml, src.name);
  }
  const xml = await fetchText(src.url, { timeout: 20000 });
  return rssItems(xml, src.name);
}

function inWindow(item, now, hours) {
  if (!item.publishedAt) return true;
  const t = Date.parse(item.publishedAt);
  if (Number.isNaN(t)) return true;
  const age = now.getTime() - t;
  return age <= hours * 3600e3 && age >= -6 * 3600e3;
}

function pickSection(src, item, rules) {
  const hay = norm(`${item.title} ${item.snippet}`);
  for (const id of src.sections || []) {
    const rule = rules.get(id);
    if (!rule) continue;
    if (rule.exclude.some((w) => w && hay.includes(w))) continue;
    // Le query Bing sono già mirate: l'articolo va nella prima sezione.
    if (src.match === false || (src.type === "bing" && src.match !== true)) return id;
    if (!rule.match.length) return id;
    if (rule.match.some((w) => w && hay.includes(w))) return id;
  }
  return null;
}

/**
 * Scarica tutte le fonti e assegna ogni articolo alla prima sezione compatibile.
 * Non lancia mai: gli errori finiscono in stats.errors.
 */
export async function collectNews(config, now = new Date(), log = () => {}) {
  const sections = config.sections || [];
  const rules = new Map(
    sections.map((s) => [
      s.id,
      {
        match: (s.match || []).map(norm).filter(Boolean),
        exclude: (s.exclude || []).map(norm).filter(Boolean),
        pool: s.pool || config.settings?.poolPerSection || 10,
      },
    ])
  );
  const buckets = new Map(sections.map((s) => [s.id, { ...s, items: [] }]));
  const sources = (config.sources || []).filter((s) => s.enabled !== false);

  const results = await pool(sources, 6, async (src) => {
    try {
      const items = await fetchSource(src);
      return { src, items };
    } catch (err) {
      return { src, error: String(err?.message || err) };
    }
  });

  const errors = [];
  const seenUrls = new Set();
  const seenTitles = new Set();
  let fetched = 0;
  let assigned = 0;

  for (const res of results) {
    if (!res) continue;
    if (res.error) {
      errors.push({ source: res.src?.name || "?", error: res.error });
      log(`  ✗ ${res.src?.name}: ${res.error}`);
      continue;
    }
    fetched += res.items.length;
    log(`  ✓ ${res.src.name}: ${res.items.length}`);
    const windowHours =
      res.src.windowHours ||
      (res.src.type === "bing"
        ? config.settings?.bingWindowHours || 96
        : config.settings?.windowHours || 30);
    for (const item of res.items) {
      if (!inWindow(item, now, windowHours)) continue;
      const urlKey = normalizeUrl(item.url);
      const titleKey = norm(item.title).slice(0, 90);
      if (seenUrls.has(urlKey) || (titleKey && seenTitles.has(titleKey))) continue;
      const target = pickSection(res.src, item, rules);
      if (!target) continue;
      seenUrls.add(urlKey);
      if (titleKey) seenTitles.add(titleKey);
      buckets.get(target).items.push({ ...item, section: target });
      assigned++;
    }
  }

  const out = sections.map((s) => {
    const bucket = buckets.get(s.id);
    bucket.items.sort(
      (a, b) => (Date.parse(b.publishedAt || 0) || 0) - (Date.parse(a.publishedAt || 0) || 0)
    );
    const poolSize = rules.get(s.id)?.pool || 10;
    // Tengono qualche item in più: main.js scarta quelli già usciti nei giorni scorsi
    // e poi riporta la sezione al pool effettivo.
    bucket.items = bucket.items.slice(0, poolSize * 2);
    return bucket;
  });

  return {
    sections: out,
    stats: {
      sourcesTotal: sources.length,
      sourcesOk: sources.length - errors.length,
      sourcesFail: errors.length,
      fetched,
      assigned,
      errors,
    },
  };
}
