import { escapeHtml, eur, pct, timeRome } from "./lib/text.js";

const CSS = `
:root{
  --bg:#0b0d12;--card:#151922;--card2:#1a1f2b;--text:#e9ecf3;--muted:#98a1b3;
  --line:#252b38;--accent:#7aa2ff;--accent2:#ffb86b;--up:#3ddc97;--down:#ff6b6b;
  color-scheme:dark;
}
@media (prefers-color-scheme: light){
  :root{--bg:#f5f6f8;--card:#fff;--card2:#f0f2f6;--text:#161a22;--muted:#5b6475;
  --line:#e3e6ec;--accent:#2f6bff;--accent2:#a86200;--up:#0a8f5b;--down:#c62828;color-scheme:light}
}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--text);
  font:16px/1.55 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,Helvetica,Arial,sans-serif}
a{color:var(--accent);text-decoration:none}
a:hover{text-decoration:underline}
.wrap{max-width:760px;margin:0 auto;padding:18px 16px 64px}
.masthead{border-top:3px solid var(--text);border-bottom:1px solid var(--line);padding:9px 0 12px;margin-bottom:6px}
.mast-top{display:flex;justify-content:space-between;gap:10px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
.mast-brand{font-family:Georgia,"Iowan Old Style","Times New Roman",serif;font-size:clamp(30px,8.5vw,46px);line-height:1.02;text-align:center;letter-spacing:.01em;margin:10px 0 9px;font-weight:700}
.mast-meta{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:13px;color:var(--muted);border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:6px 0;margin-bottom:8px}
.mast-meta strong{color:var(--text);font-weight:600}
.mast-nav{display:flex;flex-wrap:wrap;justify-content:center;gap:5px 12px;font-size:12px;line-height:1.4}
.mast-nav a{color:var(--muted)}
.mast-nav a:hover{color:var(--text)}
.mast-tools{display:flex;justify-content:center;flex-wrap:wrap;gap:8px;align-items:center;margin-top:9px;color:var(--muted);font-size:14px}
.hero{padding:10px 0 6px}
.brand{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);font-weight:600}
h1{font-size:clamp(26px,7vw,38px);line-height:1.1;margin:6px 0 12px;letter-spacing:-.02em}
.hero-meta{display:flex;flex-wrap:wrap;gap:8px;align-items:center;color:var(--muted);font-size:14px}
.chip{display:inline-flex;align-items:center;gap:6px;background:var(--card);border:1px solid var(--line);border-radius:999px;padding:5px 11px}
.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px;margin:14px 0}
.card h2{margin:0 0 12px;font-size:13px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);font-weight:700}
.lead{margin:14px 0}
.lead .kicker,.databox .kicker{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--accent2);font-weight:700;margin:0 0 6px}
.databox{border-top:2px solid var(--text);border-bottom:1px solid var(--line);padding:12px 0;margin:18px 0}
.databig{font-family:Georgia,"Iowan Old Style","Times New Roman",serif;font-size:clamp(24px,5vw,32px);line-height:1.1;font-weight:700;margin:0 0 6px;letter-spacing:-.01em}
.datatext{font-size:15px;color:var(--muted);margin:0;line-height:1.5}
.datatext b{color:var(--text)}
.lead h2{font-family:Georgia,"Iowan Old Style","Times New Roman",serif;font-size:clamp(24px,5.4vw,34px);line-height:1.16;margin:0 0 8px;letter-spacing:-.015em}
.lead h2 a{color:var(--text)}
.lead p{margin:0 0 8px}
.lead .src{font-size:13px;color:var(--muted)}
.tldr{margin:0;padding-left:20px}
.tldr li{margin:0 0 8px;font-weight:550}
.tldr li:last-child{margin-bottom:0}
.tv-block+.tv-block{margin-top:14px;border-top:1px solid var(--line);padding-top:12px}
.tv-block h3{margin:0 0 6px;font-size:14px}
.tv{list-style:none;margin:0;padding:0}
.tv li{display:flex;gap:12px;padding:7px 0;border-bottom:1px dashed var(--line)}
.tv li:last-child{border-bottom:0}
.tv time{font-variant-numeric:tabular-nums;font-weight:700;min-width:48px;color:var(--accent2)}
.tv .ev{font-weight:600}
.tv .meta{color:var(--muted);font-size:13px}
.tv .lg{opacity:.9}
.tv .ch{color:var(--muted);font-size:13px}
.tv .via{color:var(--muted);font-size:10.5px;text-transform:uppercase;letter-spacing:.06em;opacity:.8}
.tv .via::before{content:"· "}
.tv-note{color:var(--muted);font-size:12px;margin:9px 0 0;line-height:1.4}
.tv .warn{color:var(--accent2);font-size:12px}
.mk-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.mk{background:var(--card2);border:1px solid var(--line);border-radius:12px;padding:11px}
.mk-top{display:flex;justify-content:space-between;gap:8px;font-size:13px;color:var(--muted)}
.mk-price{font-size:20px;font-weight:700;margin:4px 0 6px;font-variant-numeric:tabular-nums}
.chg{font-weight:700}
.up{color:var(--up)}.down{color:var(--down)}
.spark{width:100%;height:30px;display:block;margin-top:2px}
.spark path{fill:none;stroke:var(--accent);stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round}
.mk-why{font-size:13px;color:var(--muted);margin:8px 0 0}
.drivers{font-size:14px;color:var(--muted);margin:12px 0 0}
.drivers b{color:var(--text)}
.sec{margin:30px 0 0}
.sec h2{display:flex;align-items:center;gap:8px;font-size:12px;margin:0 0 12px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted);border-bottom:3px double var(--line);padding-bottom:7px}
.sec h2 span{font-size:15px;letter-spacing:0}
.item{padding:14px 0;border-top:1px solid var(--line)}
.item:first-of-type{border-top:0;padding-top:0}
.item h3{margin:0 0 6px;font-family:Georgia,"Iowan Old Style","Times New Roman",serif;font-size:20px;line-height:1.25;font-weight:700;letter-spacing:-.01em}
.item p{margin:0 0 6px}
.summary{color:var(--text);font-family:Georgia,"Iowan Old Style","Times New Roman",serif;font-size:16px;line-height:1.5}
.why{color:var(--muted);font-size:14px;border-left:2px solid var(--accent);padding-left:9px}
.src{display:flex;gap:8px;color:var(--muted);font-size:12.5px;text-transform:uppercase;letter-spacing:.05em}
.briefs{margin-top:12px;border-top:1px solid var(--line);padding-top:10px}
.briefs h4{margin:0 0 6px;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted)}
.briefs ul{list-style:none;margin:0;padding:0}
.briefs li{padding:5px 0;border-bottom:1px dotted var(--line);font-size:14px;line-height:1.4}
.briefs li:last-child{border-bottom:0}
.briefs .b-src{color:var(--muted);font-size:12px;margin-left:6px;white-space:nowrap}
.empty{color:var(--muted);font-size:14px;margin:4px 0}
.warnbox{background:var(--card2);border:1px solid var(--line);color:var(--muted);border-radius:12px;padding:10px 12px;font-size:13px;margin:12px 0}
footer{margin-top:38px;padding-top:16px;border-top:1px solid var(--line);color:var(--muted);font-size:12.5px;line-height:1.6}
.arc{list-style:none;padding:0;margin:0}
.arc li{padding:12px 0;border-top:1px solid var(--line)}
.arc li:first-child{border-top:0}
.arc .d{font-weight:700;font-size:16px}
.arc .t{color:var(--muted);font-size:14px;margin-top:3px}
@media(max-width:420px){.item h3{font-size:18px}.mast-meta{flex-direction:column;gap:2px;align-items:flex-start}}
`;

function fmtTime(t) {
  if (!t) return "";
  return String(t).includes("T") ? timeRome(t) : String(t);
}

function changeClass(v) {
  if (v == null) return "";
  return Number(v) >= 0 ? "up" : "down";
}

function tvList(entries) {
  if (!entries?.length) return "";
  return `<ul class="tv">${entries
    .map((e) => {
      const ch = e.channel
        ? `<span class="ch">${escapeHtml(e.channel)}</span>`
        : `<span class="warn">canale da verificare</span>`;
      const league = e.league ? `<span class="lg">${escapeHtml(e.league)}</span> ` : "";
      const via = e.channelSource
        ? `<span class="via">${escapeHtml(e.channelSource)}</span>`
        : "";
      return `<li><time>${escapeHtml(fmtTime(e.time))}</time><div><div class="ev">${escapeHtml(
        e.event
      )}</div><div class="meta">${league}${ch}${via}</div></div></li>`;
    })
    .join("")}</ul>`;
}

function marketCard(m, why) {
  const price = m.price == null ? "n/d" : `€${eur(m.price, m.price >= 100 ? 2 : 4)}`;
  const chg = m.change == null ? "" : `<span class="chg ${changeClass(m.change)}">${pct(m.change)}</span>`;
  const spark = m.spark
    ? `<svg class="spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true"><path d="${m.spark}"/></svg>`
    : "";
  const note = why ? `<p class="mk-why">${escapeHtml(why)}</p>` : "";
  return `<div class="mk">
    <div class="mk-top"><span>${escapeHtml(m.symbol || "")} ${escapeHtml(m.label)}</span>${chg}</div>
    <div class="mk-price">${price}</div>${spark}${note}
  </div>`;
}

function sectionHtml(sec, skipUrl = "") {
  const list = (sec.items || []).filter((it) => it.url !== skipUrl);
  if (!list.length) return "";
  const items = list
    .map(
      (it) => `<article class="item">
      <h3><a href="${escapeHtml(it.url)}" target="_blank" rel="noopener">${escapeHtml(it.title)}</a></h3>
      ${it.summary ? `<p class="summary">${escapeHtml(it.summary)}</p>` : ""}
      ${it.why ? `<p class="why">${escapeHtml(it.why)}</p>` : ""}
      <div class="src"><span>${escapeHtml(it.source)}</span>${
        it.time ? `<span>${escapeHtml(fmtTime(it.time))}</span>` : ""
      }</div>
    </article>`
    )
    .join("");
  const briefs = (sec.briefs || []).length
    ? `<div class="briefs"><h4>In breve</h4><ul>${sec.briefs
        .map(
          (it) =>
            `<li><a href="${escapeHtml(it.url)}" target="_blank" rel="noopener">${escapeHtml(
              it.title
            )}</a><span class="b-src">${escapeHtml(it.source)}</span></li>`
        )
        .join("")}</ul></div>`
    : "";
  return `<section class="sec" id="${escapeHtml(sec.id)}">
    <h2><span aria-hidden="true">${escapeHtml(sec.icon || "•")}</span> ${escapeHtml(sec.label)}</h2>
    ${items}${briefs}
  </section>`;
}

function shell({ title, description, siteUrl, body }) {
  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#0b0d12">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
${siteUrl ? `<link rel="canonical" href="${escapeHtml(siteUrl)}">` : ""}
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<style>${CSS}</style>
</head>
<body>
<div class="wrap">
${body}
</div>
<script>
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}
</script>
</body>
</html>`;
}

export function renderEdition(data, { siteUrl = "", editionNumber = 1 } = {}) {
  const title = `Giornale — ${data.dateLong}`;
  const description = (data.tl_dr || []).slice(0, 2).join(" · ") || "Giornale personale quotidiano";

  const weather =
    data.weather && data.weather.min != null && data.weather.max != null
      ? `<span class="chip">${escapeHtml(data.weather.icon)} ${escapeHtml(
          data.weather.place
        )} ${Math.round(data.weather.min)}°–${Math.round(data.weather.max)}° · ${
          data.weather.rain ?? 0
        }% pioggia</span>`
      : "";

  const leadHtml = data.lead?.url
    ? `<section class="lead">
    <p class="kicker">Il fatto del giorno · ${escapeHtml(data.lead.section || "")}</p>
    <h2><a href="${escapeHtml(data.lead.url)}" target="_blank" rel="noopener">${escapeHtml(
        data.lead.title
      )}</a></h2>
    ${data.lead.summary ? `<p>${escapeHtml(data.lead.summary)}</p>` : ""}
    ${data.lead.why ? `<p class="why">${escapeHtml(data.lead.why)}</p>` : ""}
    <p class="src">${escapeHtml(data.lead.source || "")}</p>
  </section>`
    : "";

  const tldr = data.tl_dr?.length
    ? `<section class="card"><h2>In 30 secondi</h2><ol class="tldr">${data.tl_dr
        .map((t) => `<li>${escapeHtml(t)}</li>`)
        .join("")}</ol></section>`
    : "";

  const tvBlocks = [
    data.tv?.football?.length ? `<div class="tv-block"><h3>⚽ Calcio</h3>${tvList(data.tv.football)}</div>` : "",
    data.tv?.f1?.length ? `<div class="tv-block"><h3>🏎️ F1</h3>${tvList(data.tv.f1)}</div>` : "",
    data.tv?.motogp?.length ? `<div class="tv-block"><h3>🏍️ MotoGP</h3>${tvList(data.tv.motogp)}</div>` : "",
  ].join("");
  const skyOnNow = [...(data.tv?.football || []), ...(data.tv?.f1 || []), ...(data.tv?.motogp || [])].some((e) =>
    /sky sport/i.test(e.channel || "")
  );
  const tv = tvBlocks
    ? `<section class="card"><h2>Oggi in TV</h2>${tvBlocks}${
        skyOnNow
          ? `<p class="tv-note">I canali Sky Sport sono disponibili anche in streaming su NOW.</p>`
          : ""
      }</section>`
    : "";

  const mkCards = [...(data.markets?.crypto || []), ...(data.markets?.etfs || [])];
  const perSymbol = data.drivers?.perSymbol || {};
  const whyFor = (m) => {
    const keys = [m.code, m.short, m.symbol].filter(Boolean).map((k) => String(k).toUpperCase());
    for (const k of keys) if (perSymbol[k]) return perSymbol[k];
    return "";
  };
  // Blocco di sintesi solo se l'IA non ha spiegato i singoli simboli.
  const genericDrivers =
    !Object.keys(perSymbol).length && (data.drivers?.crypto || data.drivers?.etf)
      ? `<p class="drivers">${data.drivers.crypto ? `<b>Crypto:</b> ${escapeHtml(data.drivers.crypto)}` : ""}${
          data.drivers.crypto && data.drivers.etf ? "<br>" : ""
        }${data.drivers.etf ? `<b>ETF:</b> ${escapeHtml(data.drivers.etf)}` : ""}</p>`
      : "";
  const markets = mkCards.length
    ? `<section class="card"><h2>Mercati</h2><div class="mk-grid">${mkCards
        .map((m) => marketCard(m, whyFor(m)))
        .join("")}</div>${genericDrivers}</section>`
    : "";

  // "Il dato" come nei quotidiani: il movimento più ampio della giornata,
  // con la spiegazione già presente nelle card dei mercati.
  const movers = mkCards.filter((m) => m.change != null);
  const topMover = movers.length
    ? [...movers].sort((a, b) => Math.abs(b.change) - Math.abs(a.change))[0]
    : null;
  const topWhy = topMover ? whyFor(topMover) : "";
  const dataBox = topMover
    ? `<section class="databox">
    <p class="kicker">Il dato</p>
    <p class="databig">${escapeHtml(topMover.code || topMover.short || topMover.label || "")} <span class="${changeClass(
        topMover.change
      )}">${pct(topMover.change)}</span></p>
    <p class="datatext"><b>L'approfondimento.</b> ${escapeHtml(
      topWhy || `${topMover.label || "Mercato"} si muove tra i principali riferimenti della giornata.`
    )}</p>
  </section>`
    : "";

  const allSections = data.sections || [];
  const mkIndex = allSections.findIndex((s) => s.id === "mercati");
  const beforeMk = mkIndex >= 0 ? allSections.slice(0, mkIndex) : allSections;
  const afterMk = mkIndex >= 0 ? allSections.slice(mkIndex) : [];
  const sectionsBefore = beforeMk.map((s) => sectionHtml(s, data.lead?.url)).join("");
  const sectionsAfter = afterMk.map((s) => sectionHtml(s, data.lead?.url)).join("");

  const warnings = (data.warnings || []).length
    ? `<div class="warnbox">${data.warnings.map(escapeHtml).join("<br>")}</div>`
    : "";

  const stats = data.stats || {};
  const llm = data.llm ? `${data.llm.provider}/${data.llm.model}` : "nessuna IA";

  const body = `<header class="masthead">
    <div class="mast-top"><span>Quotidiano digitale del mattino</span><span>Aggiornamento ore ${escapeHtml(
      timeRome(data.generatedAt)
    )}</span></div>
    <div class="mast-brand">Giornale Personale</div>
    <div class="mast-meta"><span>Edizione n. ${escapeHtml(String(editionNumber))}</span><strong>${escapeHtml(
      data.dateLong
    )}</strong></div>
    <nav class="mast-nav">${(data.sections || [])
      .map((s) => `<a href="#${escapeHtml(s.id)}">${escapeHtml(s.label)}</a>`)
      .join("")}</nav>
    <div class="mast-tools">${weather}<a class="chip" href="archivio.html">Archivio</a></div>
  </header>
  ${warnings}
  ${leadHtml}
  ${dataBox}
  ${tldr}
  ${sectionsBefore}
  ${tv}
  ${sectionsAfter}
  ${markets}
  <footer>
    Edizione del ${escapeHtml(data.date)} · generata alle ${escapeHtml(timeRome(data.generatedAt))}.<br>
    ${stats.sourcesOk ?? 0}/${stats.sourcesTotal ?? 0} fonti · ${stats.fetched ?? 0} notizie lette · ${
    stats.assigned ?? 0
  } selezionate · ${escapeHtml(llm)}<br>
    Contenuti riassunti da fonti pubbliche. I diritti restano dei rispettivi editori.
  </footer>`;

  return shell({ title, description, siteUrl, body });
}

export function renderArchive(editions, { siteUrl = "" } = {}) {
  const items = editions
    .map((e) => {
      const first = (e.tl_dr || [])[0] || "";
      return `<li><a class="d" href="${escapeHtml(e.date)}.html">${escapeHtml(e.dateLong)}</a>${
        first ? `<div class="t">${escapeHtml(first)}</div>` : ""
      }</li>`;
    })
    .join("");
  const body = `<header class="hero">
    <div class="brand">Giornale personale</div>
    <h1>Archivio</h1>
    <div class="hero-meta"><a class="chip" href="index.html">Edizione di oggi</a></div>
  </header>
  <section class="card"><ul class="arc">${items || '<li class="empty">Nessuna edizione archiviata.</li>'}</ul></section>
  <footer>${editions.length} edizioni disponibili.</footer>`;
  return shell({
    title: "Archivio — Giornale personale",
    description: `Archivio delle edizioni del giornale personale (${editions.length}).`,
    siteUrl,
    body,
  });
}

export const MANIFEST = JSON.stringify(
  {
    name: "Giornale personale",
    short_name: "Giornale",
    description: "Il mio giornale quotidiano personalizzato",
    start_url: "index.html",
    scope: "./",
    display: "standalone",
    background_color: "#0b0d12",
    theme_color: "#0b0d12",
    icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  },
  null,
  2
);

export const SERVICE_WORKER = `const CACHE = "giornale-v1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(event.request, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
`;

export const ROBOTS = "User-agent: *\nDisallow: /\n";

export const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<rect width="512" height="512" rx="112" fill="#0b0d12"/>
<rect x="96" y="112" width="320" height="288" rx="28" fill="#151922" stroke="#2b3241" stroke-width="8"/>
<rect x="136" y="152" width="120" height="34" rx="8" fill="#7aa2ff"/>
<rect x="136" y="208" width="240" height="16" rx="8" fill="#3a4356"/>
<rect x="136" y="240" width="240" height="16" rx="8" fill="#3a4356"/>
<rect x="136" y="272" width="170" height="16" rx="8" fill="#3a4356"/>
<rect x="136" y="316" width="80" height="48" rx="10" fill="#ffb86b"/>
<rect x="232" y="316" width="144" height="12" rx="6" fill="#3a4356"/>
<rect x="232" y="340" width="120" height="12" rx="6" fill="#3a4356"/>
</svg>`;
