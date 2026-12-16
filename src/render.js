import { escapeHtml, eur, pct, timeRome } from "./lib/text.js";

const CSS = `
:root{
  --desk:#d4cec3;--paper:#faf8f2;--ink:#141414;--muted:#55524b;--line:#c9c3b6;--rule:#1a1a1a;--tint:#f1ede2;
  --accent:#8c1d18;--shadow:0 22px 50px -24px rgba(0,0,0,.45),0 4px 14px rgba(0,0,0,.14);
  --serif:"Iowan Old Style","Palatino Linotype",Georgia,"Times New Roman",serif;
  --sans:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,Helvetica,Arial,sans-serif;
  color-scheme:light;
}
@media (prefers-color-scheme: dark){
  :root{--desk:#0c0d10;--paper:#17191e;--ink:#eceae4;--muted:#a29e96;--line:#32353e;--rule:#d8d4ca;--tint:#20232b;
  --accent:#e05a4f;--shadow:0 24px 55px -22px rgba(0,0,0,.85);color-scheme:dark}
}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
html,body{height:100%}
body{margin:0;background:var(--desk);color:var(--ink);font:14.5px/1.48 var(--serif)}
a{color:inherit;text-decoration:none}
button{font:inherit;color:inherit}

/* ---------- barra comandi minima ---------- */
.topbar{position:fixed;top:0;left:0;right:0;height:48px;z-index:30;display:flex;align-items:center;gap:10px;
  padding:0 max(12px,env(safe-area-inset-left));background:#141414;color:#faf8f2;
  border-bottom:2px solid var(--accent);font-family:var(--sans)}
.brandmini{font-family:var(--serif);font-weight:800;font-size:15px;letter-spacing:.03em;text-transform:uppercase;white-space:nowrap}
.editionmini{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#b8b3a8;white-space:nowrap}
.nav{margin-left:auto;display:flex;align-items:center;gap:6px}
.icobtn{width:32px;height:32px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;
  display:grid;place-items:center;font-size:18px;line-height:1;cursor:pointer}
.icobtn:hover:not(:disabled){background:var(--accent)}
.icobtn:disabled{opacity:.3;cursor:default}
.counter{font-variant-numeric:tabular-nums;font-size:11.5px;color:#b8b3a8;min-width:58px;text-align:center}
.counter b{color:#fff}
.modebtn{height:32px;padding:0 10px;border:1px solid rgba(255,255,255,.28);background:transparent;color:#fff;
  font-size:10.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;cursor:pointer;white-space:nowrap;
  display:inline-flex;align-items:center}
.modebtn:hover{background:var(--accent);border-color:var(--accent)}

/* ---------- sfogliabile: singola pagina su mobile, doppia affiancata su PC ---------- */
.app{min-height:100dvh}
.deck{position:fixed;top:48px;left:0;right:0;bottom:56px;display:flex;overflow-x:auto;overflow-y:hidden;
  scroll-snap-type:x mandatory;scroll-behavior:smooth;padding:10px 0;scrollbar-width:none;overscroll-behavior-x:contain}
.deck::-webkit-scrollbar{display:none}
.sheet{flex:0 0 100%;min-width:0;display:flex;justify-content:center;scroll-snap-align:start;
  scroll-snap-stop:always;padding:0 8px}
.page{position:relative;width:100%;max-width:760px;height:100%;overflow-y:auto;overscroll-behavior:contain;
  background:var(--paper);border:1px solid var(--line);box-shadow:var(--shadow);
  display:flex;flex-direction:column}
.page-inner{padding:18px 20px 14px;flex:1;display:flex;flex-direction:column}

@media (min-width:1024px){
  .deck{padding:14px 24px}
  .sheet{flex:0 0 50%;padding:0;justify-content:stretch}
  .sheet:nth-child(odd){padding-left:4px;scroll-snap-align:start}
  .sheet:nth-child(even){padding-right:4px;scroll-snap-align:none}
  .page{max-width:none}
  .sheet:nth-child(odd) .page{
    border-right:1px solid var(--line);
    box-shadow:inset -14px 0 22px -18px rgba(0,0,0,.28),-6px 14px 28px -18px rgba(0,0,0,.35);
  }
  .sheet:nth-child(even) .page{
    border-left:1px solid var(--line);
    box-shadow:inset 14px 0 22px -18px rgba(0,0,0,.28),6px 14px 28px -18px rgba(0,0,0,.35);
  }
  .page-inner{padding:20px 26px 14px}
}

/* ---------- testata Prima Pagina (stile quotidiano classico) ---------- */
.mast-top{display:flex;justify-content:space-between;align-items:center;gap:8px;font-family:var(--sans);
  font-size:9.5px;letter-spacing:.11em;text-transform:uppercase;color:var(--muted);font-weight:700;
  border-top:2px solid var(--rule);border-bottom:1px solid var(--line);padding:5px 0}
.mast-title{text-align:center;font-family:var(--serif);font-size:clamp(30px,5.5vw,48px);font-weight:900;
  letter-spacing:.03em;text-transform:uppercase;margin:10px 0 8px;line-height:.98}
.mast-strip{text-align:center;font-family:var(--sans);font-size:9.5px;letter-spacing:.09em;text-transform:uppercase;
  color:var(--muted);font-weight:700;border-top:1px solid var(--rule);border-bottom:3px double var(--rule);
  padding:5px 0;margin-bottom:14px}
.mast-strip a{cursor:pointer}
.mast-strip a:hover{color:var(--accent);text-decoration:underline}

/* ---------- griglia Prima Pagina ---------- */
.front-grid{display:grid;grid-template-columns:1fr;gap:14px;flex:1}
@media (min-width:680px){
  .front-grid{grid-template-columns:1.35fr 1fr;gap:18px}
  .front-side{border-left:1px solid var(--line);padding-left:16px}
}
.kicker{font-family:var(--sans);font-size:9.5px;letter-spacing:.13em;text-transform:uppercase;font-weight:800;
  color:var(--accent);margin:0 0 4px}
.art-link{display:block;padding:4px 0;transition:color .12s}
.art-link:hover .art-h{color:var(--accent);text-decoration:underline}
.art-h{font-family:var(--serif);font-weight:800;line-height:1.12;margin:0 0 6px;letter-spacing:-.015em}
.art-h.lead{font-size:clamp(22px,3.2vw,30px)}
.art-h.mid{font-size:clamp(17px,2.2vw,21px)}
.art-h.sub{font-size:15.5px}
.art-deck{font-size:13.5px;line-height:1.42;color:var(--muted);margin:0 0 6px;font-style:italic}
.art-body{font-size:13.5px;line-height:1.48;margin:0 0 6px;text-align:justify}
.art-src{font-family:var(--sans);font-size:9.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);
  font-weight:700;margin:0}
.front-side .side-item{padding-bottom:12px;margin-bottom:12px;border-bottom:1px solid var(--line)}
.front-side .side-item:last-child{border-bottom:0;margin-bottom:0;padding-bottom:0}

/* ---------- striscia rimandi pagine in fondo alla Prima Pagina ---------- */
.front-index{margin-top:14px;padding-top:10px;border-top:2px solid var(--rule);
  display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:8px 14px;font-family:var(--sans);font-size:11px;line-height:1.35}
.front-index a{display:block;cursor:pointer}
.front-index a:hover{color:var(--accent)}
.front-index b{color:var(--accent);font-weight:800;letter-spacing:.04em}

/* ---------- intestazione pagine interne ---------- */
.sec-head{display:flex;justify-content:space-between;align-items:baseline;gap:10px;
  border-bottom:3px double var(--rule);padding-bottom:5px;margin-bottom:14px}
.sec-head h2{font-family:var(--serif);font-size:clamp(20px,3vw,26px);font-weight:900;letter-spacing:.03em;
  text-transform:uppercase;margin:0}
.sec-head span{font-family:var(--sans);font-size:9.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);font-weight:700}

/* ---------- layout interno a 2 colonne stile quotidiano ---------- */
.page-cols{display:grid;grid-template-columns:1fr;gap:14px;flex:1}
@media (min-width:640px){
  .page-cols{grid-template-columns:1.55fr 1fr;gap:18px}
  .col-side{border-left:1px solid var(--line);padding-left:15px}
}
.col-main .story-block{padding-bottom:13px;margin-bottom:13px;border-bottom:1px solid var(--line)}
.col-main .story-block:last-child{border-bottom:0;margin-bottom:0;padding-bottom:0}

.box-head{font-family:var(--sans);font-size:10px;letter-spacing:.14em;text-transform:uppercase;font-weight:800;
  border-top:2px solid var(--rule);border-bottom:1px solid var(--rule);padding:4px 0;margin:0 0 8px}
.brief-item{display:block;padding:7px 0;border-bottom:1px dashed var(--line)}
.brief-item:last-child{border-bottom:0}
.brief-item:hover b{color:var(--accent);text-decoration:underline}
.brief-item b{display:block;font-family:var(--serif);font-size:13.5px;line-height:1.28;margin-bottom:2px}
.brief-item span{display:block;font-family:var(--sans);font-size:9.5px;color:var(--muted);text-transform:uppercase;letter-spacing:.05em}

.fact-box{margin-top:14px;padding:10px 12px;background:var(--tint);border-top:2px solid var(--accent);border-bottom:1px solid var(--line)}
.fact-box h4{font-family:var(--sans);font-size:9.5px;letter-spacing:.13em;text-transform:uppercase;color:var(--accent);margin:0 0 5px}
.fact-box p{margin:0;font-size:12.5px;line-height:1.42}

/* ---------- TV, Mercati, Sportelli ---------- */
.tv-list{list-style:none;margin:0;padding:0;font-family:var(--sans);font-size:12px}
.tv-list li{display:grid;grid-template-columns:46px 1fr;gap:8px;padding:6px 0;border-bottom:1px dashed var(--line)}
.tv-list time{font-weight:800;color:var(--accent);font-variant-numeric:tabular-nums}
.tv-list .ch{display:inline-block;background:var(--ink);color:var(--paper);padding:1px 5px;font-size:9.5px;font-weight:700;margin-left:4px}
.mk-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;font-family:var(--sans)}
.mk-card{border:1px solid var(--line);padding:8px;background:var(--tint)}
.mk-card .lbl{font-size:10px;color:var(--muted);font-weight:700;text-transform:uppercase}
.mk-card .pr{font-family:var(--serif);font-size:18px;font-weight:800;margin:3px 0}
.up{color:#0f8a57;font-weight:800;font-size:11px}.down{color:#c92a2a;font-weight:800;font-size:11px}

/* ---------- piè di pagina classico ---------- */
.folio{display:flex;justify-content:space-between;gap:10px;margin-top:auto;padding-top:8px;
  border-top:1px solid var(--rule);font-family:var(--sans);font-size:9.5px;letter-spacing:.08em;
  text-transform:uppercase;color:var(--muted);font-weight:700}

/* ---------- barra indice in basso ---------- */
.rail{position:fixed;left:0;right:0;bottom:0;height:56px;z-index:30;display:flex;align-items:center;gap:5px;
  overflow-x:auto;padding:0 max(10px,env(safe-area-inset-left));scrollbar-width:none;
  background:#141414;border-top:2px solid var(--accent);font-family:var(--sans)}
.rail::-webkit-scrollbar{display:none}
.rail button{flex:0 0 auto;display:flex;align-items:center;gap:5px;padding:6px 9px;
  border:1px solid rgba(255,255,255,.22);background:transparent;color:#c9ccd3;
  font-size:10.5px;font-weight:700;white-space:nowrap;cursor:pointer}
.rail button b{font-size:9.5px;color:#e6b83a}
.rail button[aria-current="true"]{background:var(--accent);border-color:#fff;color:#fff}
.rail button[aria-current="true"] b{color:#fff}

/* ---------- modalità scorrimento verticale ---------- */
.app[data-mode="read"] .deck{position:static;display:block;overflow:visible;padding:60px 0 70px}
.app[data-mode="read"] .sheet{display:block;height:auto;max-width:840px;margin:0 auto 18px;padding:0 10px;scroll-snap-align:none}
.app[data-mode="read"] .page{height:auto;overflow:visible}

/* ---------- archivio ---------- */
.arch-wrap{max-width:740px;margin:0 auto;padding:66px 14px 36px}
.arch-card{background:var(--paper);border:1px solid var(--line);padding:22px;box-shadow:var(--shadow)}
.arch-list{list-style:none;margin:12px 0 0;padding:0}
.arch-list li{border-top:1px solid var(--line)}
.arch-list a{display:flex;justify-content:space-between;align-items:center;padding:11px 6px}
.arch-list a:hover{background:var(--tint);color:var(--accent)}
.arch-tag{font-family:var(--sans);font-size:10px;font-weight:800;text-transform:uppercase;padding:2px 7px;background:var(--ink);color:var(--paper)}

@media (max-width:480px){.editionmini{display:none}.page-inner{padding:14px 14px 12px}}
`;

function attr(s) {
  return escapeHtml(String(s ?? "")).replace(/"/g, "&quot;");
}

function fmtTime(t) {
  if (!t) return "";
  return String(t).includes("T") ? timeRome(t) : String(t);
}

function snippet(text, max = 180) {
  const s = String(text || "").trim();
  if (!s || s.length <= max) return s;
  return `${s.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

function changeClass(v) {
  if (v == null) return "";
  return Number(v) >= 0 ? "up" : "down";
}

function dateSlash(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso || "");
}

const CLIENT_JS = `
(function () {
  var app = document.querySelector(".app");
  var deck = document.getElementById("deck");
  var sheets = [].slice.call(document.querySelectorAll(".sheet"));
  var rail = [].slice.call(document.querySelectorAll(".rail button"));
  var counter = document.querySelector(".counter b");
  var totalEl = document.querySelector(".counter span");
  var prev = document.querySelector('[data-nav="prev"]');
  var next = document.querySelector('[data-nav="next"]');
  var modeBtn = document.querySelector(".modebtn");
  var index = 0;

  function mode() { return app.getAttribute("data-mode") === "read" ? "read" : "flip"; }
  function isSpread() { return mode() === "flip" && window.innerWidth >= 1024; }
  function stepSize() { return isSpread() ? 2 : 1; }

  function setUI() {
    var spread = isSpread();
    var endIdx = spread ? Math.min(sheets.length - 1, index + 1) : index;
    if (counter) counter.textContent = spread && endIdx > index ? (index + 1) + "-" + (endIdx + 1) : String(index + 1);
    if (totalEl) totalEl.textContent = String(sheets.length);
    for (var i = 0; i < rail.length; i++) {
      var active = spread ? (i === index || i === endIdx) : (i === index);
      rail[i].setAttribute("aria-current", active ? "true" : "false");
    }
    if (prev) prev.disabled = index <= 0;
    if (next) next.disabled = endIdx >= sheets.length - 1;
  }

  function go(i, smooth) {
    var spread = isSpread();
    i = Math.max(0, Math.min(sheets.length - 1, i));
    if (spread && i % 2 === 1) i = Math.max(0, i - 1);
    index = i;
    var behavior = smooth === false ? "auto" : "smooth";
    if (mode() === "flip") {
      var unit = spread ? deck.clientWidth / 2 : deck.clientWidth;
      deck.scrollTo({ left: i * unit, behavior: behavior });
    } else {
      sheets[i].scrollIntoView({ behavior: behavior, block: "start" });
    }
    setUI();
  }

  var raf = 0;
  deck.addEventListener("scroll", function () {
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      if (mode() !== "flip") return;
      var spread = isSpread();
      var unit = spread ? deck.clientWidth / 2 : deck.clientWidth;
      var i = Math.round(deck.scrollLeft / Math.max(1, unit));
      if (spread && i % 2 === 1) i = Math.max(0, i - 1);
      if (i !== index) { index = i; setUI(); }
    });
  }, { passive: true });

  if (prev) prev.addEventListener("click", function () { go(index - stepSize()); });
  if (next) next.addEventListener("click", function () { go(index + stepSize()); });
  rail.forEach(function (b, i) { b.addEventListener("click", function () { go(i); }); });

  document.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") { e.preventDefault(); go(index + stepSize()); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); go(index - stepSize()); }
  });

  [].slice.call(document.querySelectorAll("[data-goto]")).forEach(function (el) {
    el.addEventListener("click", function (e) {
      e.preventDefault();
      var id = el.getAttribute("data-goto");
      for (var i = 0; i < sheets.length; i++) {
        if (sheets[i].id === id) { go(i); break; }
      }
    });
  });

  function applyMode(m) {
    app.setAttribute("data-mode", m);
    try { localStorage.setItem("gp-mode", m); } catch (e) {}
    if (modeBtn) modeBtn.textContent = m === "read" ? "Sfoglia" : "Scorri";
    if (m === "flip") requestAnimationFrame(function () { go(index, false); });
    else setUI();
  }
  if (modeBtn) modeBtn.addEventListener("click", function () {
    applyMode(mode() === "flip" ? "read" : "flip");
  });

  requestAnimationFrame(function () { go(0, false); });
  window.addEventListener("resize", function () { if (mode() === "flip") go(index, false); });
})();
`;

function shell({ title, description, body }) {
  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${attr(description)}">
<style>${CSS}</style>
</head>
<body>${body}</body>
</html>`;
}

export function renderEdition(data, { editionNumber = 1 } = {}) {
  const slotLabel = data.slotLabel || (data.slot === "sera" ? "Edizione della Sera" : "Edizione del Mattino");
  const isEvening = data.slot === "sera";
  const genTime = data.generatedAt ? timeRome(data.generatedAt) : isEvening ? "19:30" : "07:30";
  const slashDate = dateSlash(data.date);

  const activeSections = (data.sections || []).filter(
    (s) => (s.items?.length || 0) + (s.briefs?.length || 0) > 0
  );

  // Calcoliamo prima le pagine interne per poter costruire i rimandi "PAG. X" in Prima Pagina
  const internalPages = [];
  let pNum = 2;

  for (const sec of activeSections) {
    internalPages.push({ type: "section", id: `sec-${sec.id}`, label: sec.label, pageNum: pNum++, sec });
  }
  const tv = data.tv || {};
  const hasTv = (tv.football?.length || 0) + (tv.f1?.length || 0) + (tv.motogp?.length || 0) > 0;
  if (hasTv) {
    internalPages.push({ type: "tv", id: "tv", label: "Sport in TV", pageNum: pNum++ });
  }
  const crypto = data.markets?.crypto || [];
  const etfs = data.markets?.etfs || [];
  if (crypto.length || etfs.length) {
    internalPages.push({ type: "markets", id: "mercati", label: "Economia & Mercati", pageNum: pNum++ });
  }

  const totalPages = 1 + internalPages.length;

  // 1. PRIMA PAGINA (stile quotidiano classico: testata, apertura, 2 spalle, striscia rimandi pagine)
  const lead = data.lead || activeSections[0]?.items?.[0] || null;
  const sidePicks = [];
  for (const sec of activeSections) {
    for (const it of sec.items || []) {
      if (it.url === lead?.url) continue;
      sidePicks.push({ ...it, secLabel: sec.label });
      break;
    }
    if (sidePicks.length >= 2) break;
  }

  const stripLinks = internalPages
    .map((p) => `<a href="#${attr(p.id)}" data-goto="${attr(p.id)}">${escapeHtml(p.label)}</a>`)
    .join(" • ");

  const frontIndexHtml = internalPages
    .map((p) => {
      const preview =
        p.type === "section"
          ? p.sec.items?.[0]?.title || p.sec.briefs?.[0]?.title || ""
          : p.type === "tv"
          ? "Calendario partite ed eventi sportivi di oggi in TV"
          : "Quotazioni crypto, ETF e andamento mercati";
      return `<a href="#${attr(p.id)}" data-goto="${attr(p.id)}"><b>PAG. ${p.pageNum} ${escapeHtml(
        p.label.toUpperCase()
      )}:</b> ${escapeHtml(snippet(preview, 75))}</a>`;
    })
    .join("");

  const w = data.weather;
  const weatherLine =
    w && w.min != null && w.max != null
      ? `${w.icon || ""} ${escapeHtml(w.place)} ${Math.round(w.min)}°/${Math.round(w.max)}°`
      : "";

  const leadHtml = lead
    ? `<a class="art-link" href="${attr(lead.url)}" target="_blank" rel="noopener">
        <p class="kicker">In apertura</p>
        <h1 class="art-h lead">${escapeHtml(lead.title)}</h1>
        ${lead.why ? `<p class="art-deck">${escapeHtml(snippet(lead.why, 150))}</p>` : ""}
        ${lead.summary ? `<p class="art-body">${escapeHtml(snippet(lead.summary, 320))}</p>` : ""}
        <p class="art-src">Fonte: ${escapeHtml(lead.source || "Redazione")} ↗</p>
      </a>`
    : `<h1 class="art-h lead">Edizione del ${escapeHtml(data.dateLong || data.date)}</h1>`;

  const sideHtml = sidePicks
    .map(
      (it) => `<div class="side-item"><a class="art-link" href="${attr(it.url)}" target="_blank" rel="noopener">
        <p class="kicker">${escapeHtml(it.secLabel)}</p>
        <h3 class="art-h mid">${escapeHtml(it.title)}</h3>
        ${it.summary ? `<p class="art-body">${escapeHtml(snippet(it.summary, 165))}</p>` : ""}
        <p class="art-src">Fonte: ${escapeHtml(it.source || "")} ↗</p>
      </a></div>`
    )
    .join("");

  const pages = [];
  pages.push({
    id: "prima",
    label: "Prima",
    html: `<section class="sheet" id="prima"><div class="page"><div class="page-inner">
      <div class="mast-top">
        <span>EDIZIONE N. ${editionNumber}</span>
        <span>QUOTIDIANO DIGITALE ${isEvening ? "DELLA SERA" : "DEL MATTINO"} • ORE ${escapeHtml(genTime)}${
          weatherLine ? ` • ${weatherLine}` : ""
        }</span>
        <span>${escapeHtml((data.dateLong || data.date).toUpperCase())}</span>
      </div>
      <div class="mast-title">Il Giornale Personale</div>
      <div class="mast-strip">${stripLinks}</div>
      <div class="front-grid">
        <div class="front-main">${leadHtml}</div>
        <div class="front-side">${sideHtml}</div>
      </div>
      <div class="front-index">${frontIndexHtml}</div>
      <footer class="folio"><span>Il Giornale Personale • ${escapeHtml(slotLabel)}</span><span>Pagina 1 di ${totalPages}</span></footer>
    </div></div></section>`,
  });

  // 2. PAGINE INTERNE
  for (const p of internalPages) {
    if (p.type === "section") {
      const sec = p.sec;
      const items = sec.items || [];
      const mainItems = items.slice(0, 3);
      const extraBriefs = [...items.slice(3), ...(sec.briefs || [])];

      const mainHtml = mainItems
        .map(
          (it, idx) => `<article class="story-block"><a class="art-link" href="${attr(
            it.url
          )}" target="_blank" rel="noopener">
            <p class="kicker">${escapeHtml(sec.label)}${it.time ? ` • ${escapeHtml(fmtTime(it.time))}` : ""}</p>
            <h3 class="art-h ${idx === 0 ? "mid" : "sub"}">${escapeHtml(it.title)}</h3>
            ${it.why ? `<p class="art-deck">${escapeHtml(snippet(it.why, 130))}</p>` : ""}
            ${it.summary ? `<p class="art-body">${escapeHtml(snippet(it.summary, 220))}</p>` : ""}
            <p class="art-src">Fonte: ${escapeHtml(it.source || "")} ↗</p>
          </a></article>`
        )
        .join("");

      const briefsHtml = extraBriefs.length
        ? `<h4 class="box-head">In breve</h4>${extraBriefs
            .slice(0, 6)
            .map(
              (b) => `<a class="brief-item" href="${attr(b.url)}" target="_blank" rel="noopener">
                <b>${escapeHtml(b.title)}</b>
                <span>Fonte: ${escapeHtml(b.source || "")} ↗</span>
              </a>`
            )
            .join("")}`
        : "";

      const utilityBox =
        sec.id === "utility" && data.utilityLinks?.length
          ? `<div class="fact-box"><h4>Sportelli utili</h4><p>${data.utilityLinks
              .map((u) => `<a href="${attr(u.url)}" target="_blank" rel="noopener" style="text-decoration:underline">${escapeHtml(u.label)}</a>`)
              .join(" • ")}</p></div>`
          : "";

      pages.push({
        id: p.id,
        label: sec.label,
        html: `<section class="sheet" id="${attr(p.id)}"><div class="page"><div class="page-inner">
          <header class="sec-head">
            <h2>${escapeHtml(sec.label)}</h2>
            <span>GIORNALE PERSONALE • ${escapeHtml(slashDate)} • PAGINA ${p.pageNum}</span>
          </header>
          <div class="page-cols">
            <div class="col-main">${mainHtml}</div>
            <aside class="col-side">${briefsHtml}${utilityBox}</aside>
          </div>
          <footer class="folio"><span>Il Giornale Personale • ${escapeHtml(slotLabel)}</span><span>Pagina ${p.pageNum} di ${totalPages}</span></footer>
        </div></div></section>`,
      });
    } else if (p.type === "tv") {
      const renderTv = (title, list) =>
        list?.length
          ? `<div style="margin-bottom:14px"><h4 class="box-head">${title}</h4><ul class="tv-list">${list
              .map(
                (e) =>
                  `<li><time>${escapeHtml(fmtTime(e.time))}</time><div><b>${escapeHtml(e.event)}</b>${
                    e.channel ? `<span class="ch">${escapeHtml(e.channel)}</span>` : ""
                  }</div></li>`
              )
              .join("")}</ul></div>`
          : "";
      pages.push({
        id: p.id,
        label: "In TV",
        html: `<section class="sheet" id="${attr(p.id)}"><div class="page"><div class="page-inner">
          <header class="sec-head">
            <h2>Sport in TV</h2>
            <span>GIORNALE PERSONALE • ${escapeHtml(slashDate)} • PAGINA ${p.pageNum}</span>
          </header>
          ${renderTv("⚽ Calcio", tv.football)}
          ${renderTv("🏎️ Formula 1", tv.f1)}
          ${renderTv("🏍️ MotoGP", tv.motogp)}
          <footer class="folio"><span>Il Giornale Personale • ${escapeHtml(slotLabel)}</span><span>Pagina ${p.pageNum} di ${totalPages}</span></footer>
        </div></div></section>`,
      });
    } else if (p.type === "markets") {
      const cards = [...crypto, ...etfs]
        .map((m) => {
          const price = m.price == null ? "n/d" : `€${eur(m.price, m.price >= 100 ? 2 : 4)}`;
          const chg = m.change == null ? "" : `<span class="${changeClass(m.change)}">${pct(m.change)}</span>`;
          return `<div class="mk-card"><div class="lbl">${escapeHtml(m.symbol || "")} ${escapeHtml(m.label)}</div><div class="pr">${price}</div>${chg}</div>`;
        })
        .join("");
      pages.push({
        id: p.id,
        label: "Mercati",
        html: `<section class="sheet" id="${attr(p.id)}"><div class="page"><div class="page-inner">
          <header class="sec-head">
            <h2>Economia & Mercati</h2>
            <span>GIORNALE PERSONALE • ${escapeHtml(slashDate)} • PAGINA ${p.pageNum}</span>
          </header>
          <div class="mk-list">${cards}</div>
          ${data.drivers?.crypto ? `<div class="fact-box"><h4>Crypto</h4><p>${escapeHtml(data.drivers.crypto)}</p></div>` : ""}
          ${data.drivers?.etf ? `<div class="fact-box"><h4>Mercati</h4><p>${escapeHtml(data.drivers.etf)}</p></div>` : ""}
          <footer class="folio"><span>Il Giornale Personale • ${escapeHtml(slotLabel)}</span><span>Pagina ${p.pageNum} di ${totalPages}</span></footer>
        </div></div></section>`,
      });
    }
  }

  const railButtons = pages
    .map(
      (p, i) =>
        `<button type="button" aria-current="${i === 0 ? "true" : "false"}"><b>${String(i + 1).padStart(
          2,
          "0"
        )}</b> ${escapeHtml(p.label)}</button>`
    )
    .join("");

  const body = `
<div class="app" data-mode="flip">
  <header class="topbar">
    <a class="brandmini" href="index.html">Il Giornale Personale</a>
    <span class="editionmini">${escapeHtml(slashDate)} · ${escapeHtml(slotLabel)}</span>
    <div class="nav">
      <button class="icobtn" type="button" data-nav="prev" aria-label="Pagina precedente">‹</button>
      <span class="counter"><b>1</b> / <span>${pages.length}</span></span>
      <button class="icobtn" type="button" data-nav="next" aria-label="Pagina successiva">›</button>
      <button class="modebtn" type="button">Scorri</button>
      <a class="modebtn" href="archivio.html">Archivio</a>
    </div>
  </header>
  <main class="deck" id="deck">${pages.map((p) => p.html).join("")}</main>
  <nav class="rail" aria-label="Indice pagine">${railButtons}</nav>
</div>
<script>${CLIENT_JS}</script>`;

  return shell({
    title: `Il Giornale Personale — ${slashDate} (${slotLabel})`,
    description: `Quotidiano digitale del ${data.dateLong || data.date}`,
    body,
  });
}

export function renderArchive(editions) {
  const rows = (editions || [])
    .map((ed) => {
      const slug = ed.editionId || ed.date;
      const tag = ed.slot === "sera" ? "Sera" : "Mattina";
      return `<li><a href="${attr(slug)}.html"><span><b>${escapeHtml(ed.dateLong || ed.date)}</b></span><span class="arch-tag">${tag}</span></a></li>`;
    })
    .join("");
  const body = `
<header class="topbar">
  <a class="brandmini" href="index.html">Il Giornale Personale</a>
  <span class="editionmini">Archivio</span>
  <div class="nav"><a class="modebtn" href="index.html">Ultima edizione</a></div>
</header>
<main class="arch-wrap">
  <div class="arch-card">
    <header class="sec-head"><h2>Archivio Edizioni</h2><span>${editions.length} numeri</span></header>
    <ul class="arch-list">${rows || "<li>Nessuna edizione in archivio.</li>"}</ul>
  </div>
</main>`;
  return shell({ title: "Archivio — Il Giornale Personale", description: "Archivio delle edizioni", body });
}

export const MANIFEST = JSON.stringify(
  {
    name: "Il Giornale Personale",
    short_name: "Giornale",
    start_url: "./index.html",
    display: "standalone",
    background_color: "#faf8f2",
    theme_color: "#141414",
    icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml" }],
  },
  null,
  2
);

export const SERVICE_WORKER = `self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});`;

export const ROBOTS = `User-agent: *\nDisallow: /\n`;

export const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="8" fill="#141414"/>
  <rect x="8" y="10" width="48" height="44" rx="2" fill="#faf8f2"/>
  <rect x="8" y="10" width="48" height="7" fill="#8c1d18"/>
  <rect x="14" y="23" width="22" height="5" fill="#141414"/>
  <rect x="14" y="32" width="36" height="3" fill="#55524b"/>
  <rect x="14" y="39" width="36" height="3" fill="#55524b"/>
  <rect x="14" y="46" width="24" height="3" fill="#55524b"/>
</svg>`;
