import { escapeHtml, eur, pct, timeRome } from "./lib/text.js";

const CSS = `
:root{
  --desk:#cfc7b8;--paper:#f9f4e8;--paperEdge:#eee5d2;--ink:#171614;--muted:#5c5850;--line:#c9bfa9;--tint:#f2ead8;
  --accent:#9e1b1b;--accentDark:#6e1111;--gold:#e6b83a;--whyBg:#f5e7bd;--whyInk:#1b1812;
  --shadow:0 24px 55px -28px rgba(24,18,8,.65),0 6px 16px rgba(24,18,8,.18);
  --serif:"Iowan Old Style","Palatino Linotype",Georgia,"Times New Roman",serif;
  --sans:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,Helvetica,Arial,sans-serif;
  color-scheme:light;
}
@media (prefers-color-scheme: dark){
  :root{--desk:#0c0d11;--paper:#181a20;--paperEdge:#13151a;--ink:#eceae4;--muted:#a29f96;--line:#32353f;--tint:#22252e;
  --accent:#e05246;--accentDark:#9e2a20;--gold:#d8a932;--whyBg:#2d281a;--whyInk:#f5e9c6;
  --shadow:0 26px 60px -24px rgba(0,0,0,.85),0 6px 16px rgba(0,0,0,.45);color-scheme:dark}
}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
html,body{height:100%}
body{margin:0;background:var(--desk);color:var(--ink);font:15.5px/1.52 var(--serif);
  background-image:radial-gradient(1100px 620px at 50% -10%,rgba(0,0,0,.06),transparent 70%),
    repeating-linear-gradient(90deg,transparent 0 6px,rgba(0,0,0,.014) 6px 7px);
  background-attachment:fixed}
a{color:inherit;text-decoration:none}
button{font:inherit;color:inherit}
img,svg{max-width:100%}

/* ---------- barra superiore ---------- */
.topbar{position:fixed;top:0;left:0;right:0;height:54px;z-index:30;display:flex;align-items:center;gap:10px;
  padding:0 max(12px,env(safe-area-inset-left));background:var(--ink);color:var(--paper);
  border-bottom:3px solid var(--accent);font-family:var(--sans)}
.brandmini{font-family:var(--serif);font-weight:800;font-size:17px;letter-spacing:-.02em;white-space:nowrap;color:var(--paper)}
.brandmini span{color:var(--gold)}
.editionmini{font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:#b8b3a8;white-space:nowrap}
.nav{margin-left:auto;display:flex;align-items:center;gap:6px}
.icobtn{width:34px;height:34px;border-radius:2px;border:1px solid rgba(255,255,255,.26);
  background:rgba(255,255,255,.08);color:var(--paper);
  display:grid;place-items:center;font-size:18px;line-height:1;cursor:pointer;transition:transform .12s,background .15s}
.icobtn:hover:not(:disabled){background:var(--accent)}
.icobtn:active{transform:scale(.94)}
.icobtn:disabled{opacity:.3;cursor:default}
.counter{font-variant-numeric:tabular-nums;font-size:12px;color:#b8b3a8;min-width:62px;text-align:center}
.counter b{color:var(--paper)}
.modebtn{height:34px;padding:0 11px;border-radius:2px;border:1px solid rgba(255,255,255,.28);
  background:transparent;color:var(--paper);font-size:11px;font-weight:800;letter-spacing:.06em;
  text-transform:uppercase;cursor:pointer;white-space:nowrap}
.modebtn:hover{background:var(--accent);border-color:var(--accent)}
.progress{position:fixed;top:0;left:0;height:3px;width:0;background:var(--gold);z-index:40;transition:width .25s ease}

/* ---------- sfogliabile: singola pagina su mobile, doppia pagina aperta su PC ---------- */
.app{min-height:100dvh}
.deck{position:fixed;top:54px;left:0;right:0;bottom:66px;display:flex;overflow-x:auto;overflow-y:hidden;
  scroll-snap-type:x mandatory;scroll-behavior:smooth;padding:12px 0;scrollbar-width:none;overscroll-behavior-x:contain;
  perspective:1600px}
.deck::-webkit-scrollbar{display:none}
.sheet{flex:0 0 100%;min-width:0;display:flex;justify-content:center;scroll-snap-align:start;
  scroll-snap-stop:always;padding:0 10px;transform-origin:left center}
.sheet.is-turning .page{animation:turnPage .32s cubic-bezier(.22,.7,.28,1)}
@keyframes turnPage{from{transform:rotateY(-10deg) scale(.985);filter:brightness(.93)}to{transform:none;filter:none}}

.page{position:relative;width:100%;max-width:740px;height:100%;overflow-y:auto;overscroll-behavior:contain;
  background-color:var(--paper);
  background-image:radial-gradient(rgba(0,0,0,.025) 1px,transparent 0);
  background-size:18px 18px;
  border:1.5px solid var(--ink);border-radius:2px;box-shadow:var(--shadow);scrollbar-width:thin}
.page::-webkit-scrollbar{width:5px}
.page::-webkit-scrollbar-thumb{background:var(--line)}
.page-inner{padding:20px 20px 28px}
.page.more{-webkit-mask-image:linear-gradient(to bottom,#000 calc(100% - 22px),transparent);
  mask-image:linear-gradient(to bottom,#000 calc(100% - 22px),transparent)}

/* Doppia pagina affiancata su desktop (>=1024px) tipo quotidiano aperto */
@media (min-width:1024px){
  .deck{padding:16px 28px}
  .sheet{flex:0 0 50%;padding:0;justify-content:stretch}
  .sheet:nth-child(odd){padding-left:6px;scroll-snap-align:start}
  .sheet:nth-child(even){padding-right:6px;scroll-snap-align:none}
  .page{max-width:none;border-radius:0}
  .sheet:nth-child(odd) .page{
    border-right:1px solid var(--line);
    box-shadow:inset -16px 0 24px -18px rgba(0,0,0,.28),-8px 16px 32px -18px rgba(0,0,0,.35);
  }
  .sheet:nth-child(even) .page{
    border-left:1px solid var(--line);
    box-shadow:inset 16px 0 24px -18px rgba(0,0,0,.28),8px 16px 32px -18px rgba(0,0,0,.35);
  }
  .page-inner{padding:24px 28px 34px}
}

/* ---------- testata e titoli cartacei ---------- */
.page-head{display:flex;align-items:center;gap:9px;margin:0 0 10px;color:var(--muted);font-family:var(--sans);
  font-size:10px;letter-spacing:.16em;text-transform:uppercase;font-weight:800;border-bottom:1px solid var(--ink);padding-bottom:6px}
.page-head .num{color:var(--paper);background:var(--sec,var(--accent));padding:2px 7px;border-radius:1px}
.page-head .rule{flex:1}
.page-title{font-family:var(--serif);font-size:clamp(26px,5.5vw,34px);line-height:1.05;margin:0 0 6px;
  letter-spacing:-.02em;font-weight:800}
.page-title .ico{display:inline-grid;place-items:center;width:1.1em;height:1.1em;font-size:.7em;margin-right:8px;
  vertical-align:.06em;background:var(--sec,var(--accent));color:#fff;border-radius:2px}
.page-sub{margin:0 0 14px;padding-bottom:9px;border-bottom:3px double var(--ink);color:var(--muted);
  font-size:13px;line-height:1.4;font-style:italic}
.folio{display:flex;justify-content:space-between;gap:10px;margin-top:20px;padding-top:8px;border-top:2px solid var(--ink);
  font-family:var(--sans);font-size:9.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);font-weight:700}

/* ---------- articoli cliccabili ---------- */
.story{position:relative;display:grid;grid-template-columns:32px 1fr;gap:10px;padding:12px 8px;margin:0 -8px;
  border-top:1px solid var(--line);cursor:pointer;border-radius:2px;transition:background .15s}
.story:first-of-type{border-top:2px solid var(--ink)}
.story:hover{background:var(--tint)}
.story::before{content:attr(data-n);grid-column:1;align-self:start;text-align:center;font-family:var(--serif);
  font-size:18px;font-weight:800;line-height:1;color:var(--sec,var(--accent));border:1.5px solid var(--sec,var(--accent));
  padding:4px 0;background:var(--paper)}
.story h3{grid-column:2;font-family:var(--serif);font-size:clamp(18px,3.2vw,21px);line-height:1.16;margin:0 0 6px;
  letter-spacing:-.01em;font-weight:800}
.story h3 a{text-decoration:none}
.story:hover h3{color:var(--accent)}
.story p{grid-column:2;margin:0 0 7px}
.story .sum{font-size:14.5px;line-height:1.46;color:color-mix(in srgb,var(--ink) 88%,var(--muted))}
.story .why{font-family:var(--sans);font-size:12.5px;color:var(--whyInk);background:var(--whyBg);padding:6px 9px;
  line-height:1.38;font-weight:600;border-left:3px solid var(--gold)}
.story .src{display:flex;flex-wrap:wrap;align-items:center;gap:7px;font-family:var(--sans);font-size:10px;letter-spacing:.09em;
  text-transform:uppercase;color:var(--muted);margin:0;font-weight:700}
.story .src .dot{width:4px;height:4px;border-radius:50%;background:var(--accent)}
.story .src .read-cue{margin-left:auto;color:var(--accent);font-weight:800}

.briefs{margin-top:14px;padding:0 0 4px;border:1.5px solid var(--ink);background:var(--tint)}
.briefs h4{margin:0;padding:6px 10px;background:var(--ink);color:var(--paper);font-family:var(--sans);font-size:10px;
  letter-spacing:.16em;text-transform:uppercase;font-weight:800}
.briefs ul{list-style:none;margin:0;padding:0 10px}
.briefs li{position:relative;padding:8px 0 8px 15px;border-bottom:1px dashed var(--line);font-size:14px;line-height:1.35;
  font-weight:600;cursor:pointer}
.briefs li:hover{color:var(--accent)}
.briefs li:last-child{border-bottom:0}
.briefs li::before{content:"";position:absolute;left:0;top:14px;width:6px;height:6px;background:var(--accent)}
.briefs .b-src{display:block;font-family:var(--sans);font-size:10px;letter-spacing:.08em;text-transform:uppercase;
  color:var(--muted);margin-top:2px;font-weight:700}

/* ---------- copertina da quotidiano ---------- */
.page.cover{padding:0;display:block;overflow-y:auto}
.cover-band{background:var(--paper);color:var(--ink);padding:18px 22px 14px;border-bottom:4px double var(--ink);text-align:center}
.cover-meta{display:flex;justify-content:space-between;gap:8px;font-family:var(--sans);font-size:9.5px;letter-spacing:.14em;
  text-transform:uppercase;font-weight:800;color:var(--muted);border-bottom:1px solid var(--ink);padding-bottom:6px}
.cover-brand{font-family:var(--serif);font-size:clamp(34px,7vw,52px);line-height:.95;margin:14px 0 10px;
  letter-spacing:-.03em;font-weight:800;text-transform:uppercase}
.cover-brand em{font-style:italic;color:var(--accent);font-weight:700}
.cover-date{display:inline-block;background:var(--ink);color:var(--paper);padding:3px 10px;font-family:var(--sans);
  font-size:10.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
.cover-body{display:flex;flex-direction:column;gap:12px;padding:18px 22px 24px}
.cover-lead{cursor:pointer;padding:10px;margin:-10px;border-radius:2px;transition:background .15s}
.cover-lead:hover{background:var(--tint)}
.kicker{display:inline-block;background:var(--accent);color:#fff;padding:3px 8px;font-family:var(--sans);
  font-size:10px;letter-spacing:.14em;text-transform:uppercase;font-weight:800;margin:0 0 8px}
.cover-title{font-family:var(--serif);font-size:clamp(24px,4.8vw,34px);line-height:1.06;margin:0 0 8px;
  letter-spacing:-.02em;font-weight:800}
.cover-sum{font-family:var(--serif);font-size:15.5px;line-height:1.45;margin:0 0 8px;padding-left:12px;
  border-left:4px solid var(--accent);color:color-mix(in srgb,var(--ink) 90%,var(--muted))}
.cover-why{margin:0 0 6px;background:var(--whyBg);color:var(--whyInk);padding:7px 10px;font-family:var(--sans);
  font-size:12.5px;line-height:1.4;font-weight:600}
.cover-src{font-family:var(--sans);font-size:10px;text-transform:uppercase;letter-spacing:.1em;color:var(--accent);font-weight:800;margin:0}
.chips{display:flex;flex-wrap:wrap;gap:6px;font-family:var(--sans)}
.chip{font-size:11px;padding:4px 9px;border:1px solid var(--ink);background:var(--tint);font-weight:700}
.cover-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px;font-family:var(--sans)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:10px 15px;
  background:var(--accent);color:#fff;font-size:12px;font-weight:800;border:1.5px solid var(--ink);cursor:pointer;
  text-transform:uppercase;letter-spacing:.06em}
.btn.ghost{background:var(--paper);color:var(--ink)}
.btn:hover{opacity:.92}

/* ---------- sportelli, sommario, TV, mercati, chiusura ---------- */
.service-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;margin:0 0 16px;
  padding:10px;border:1.5px solid var(--ink);background:var(--tint);font-family:var(--sans)}
.service-grid h4{grid-column:1/-1;margin:0 0 2px;font-size:10px;letter-spacing:.14em;text-transform:uppercase;font-weight:800}
.service{display:flex;gap:8px;align-items:flex-start;padding:8px;background:var(--paper);border:1px solid var(--line)}
.service:hover{border-color:var(--accent)}
.service .no{font-family:var(--serif);font-size:16px;font-weight:800;color:var(--accent);line-height:1}
.service b{display:block;font-size:12.5px;line-height:1.25}
.service span{display:block;font-size:11px;color:var(--muted);line-height:1.3;margin-top:2px}

.tldr{list-style:none;counter-reset:t;margin:0;padding:0}
.tldr li{counter-increment:t;display:grid;grid-template-columns:34px 1fr;gap:10px;padding:9px 0;
  border-top:1px solid var(--line);font-size:14.5px;line-height:1.4}
.tldr li:first-child{border-top:2px solid var(--ink)}
.tldr li::before{content:counter(t,decimal-leading-zero);font-family:var(--sans);font-size:13px;font-weight:800;
  color:var(--paper);background:var(--ink);padding:3px 0;text-align:center;align-self:start}
.index-title{font-family:var(--sans);font-size:10px;letter-spacing:.16em;text-transform:uppercase;margin:18px 0 8px;
  font-weight:800;border-bottom:2px solid var(--ink);padding-bottom:4px}
.index{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:8px;font-family:var(--sans)}
.index a{display:flex;align-items:center;gap:7px;padding:9px 10px;border:1.5px solid var(--ink);
  background:var(--tint);font-size:12px;font-weight:800}
.index a:hover{border-color:var(--accent)}
.index a .n{margin-left:auto;color:var(--accent)}

.tv-group{margin:0 0 16px;font-family:var(--sans)}
.tv-group h3{font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--paper);background:var(--ink);
  padding:5px 9px;margin:0 0 6px;font-weight:800}
.tv{list-style:none;margin:0;padding:0}
.tv li{display:grid;grid-template-columns:50px 1fr;gap:10px;padding:8px 0;border-bottom:1px dashed var(--line)}
.tv time{font-variant-numeric:tabular-nums;font-size:12px;font-weight:800;background:var(--accent);color:#fff;
  padding:4px 0;text-align:center;align-self:start}
.tv .ev{font-weight:800;font-size:13.5px;line-height:1.28}
.tv .meta{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;font-size:11px;color:var(--muted)}
.tv .ch{color:#fff;background:var(--ink);padding:1px 7px;font-size:10px;font-weight:800}
.tv .warn{color:var(--accent);font-weight:700}

.mk-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;font-family:var(--sans)}
.mk{border:1.5px solid var(--ink);padding:10px;background:var(--paper)}
.mk-top{display:flex;justify-content:space-between;gap:6px;font-size:11px;color:var(--muted);font-weight:700}
.mk-price{font-family:var(--serif);font-size:22px;font-weight:800;margin:5px 0 3px;font-variant-numeric:tabular-nums}
.chg{font-weight:800;font-size:11px;padding:1px 6px;border:1px solid currentColor}
.up{color:#0f9d63}.down{color:#d93a3a}
@media (prefers-color-scheme: dark){.up{color:#3ddc97}.down{color:#ff7b7b}}
.spark{width:100%;height:26px;display:block;margin-top:2px}
.spark path{fill:none;stroke:var(--accent);stroke-width:1.8}
.mk-why,.drivers{font-size:12px;color:var(--muted);margin:8px 0 0;line-height:1.45}

.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;font-family:var(--sans)}
.stat{border:1.5px solid var(--ink);padding:10px;background:var(--tint)}
.stat b{display:block;font-family:var(--serif);font-size:22px}
.stat span{font-size:9.5px;color:var(--muted);text-transform:uppercase;letter-spacing:.1em;font-weight:800}
.warnbox{border:1.5px solid var(--accent);background:var(--tint);padding:10px;font-family:var(--sans);font-size:12px;margin-top:12px}
.fine{font-family:var(--sans);font-size:12px;color:var(--muted);line-height:1.55;margin-top:12px}

/* ---------- barra indice in basso ---------- */
.rail{position:fixed;left:0;right:0;bottom:0;height:66px;z-index:30;display:flex;align-items:center;gap:6px;
  overflow-x:auto;padding:0 max(10px,env(safe-area-inset-left));scrollbar-width:none;
  background:var(--ink);border-top:3px solid var(--accent);font-family:var(--sans)}
.rail::-webkit-scrollbar{display:none}
.rail button{flex:0 0 auto;display:flex;align-items:center;gap:6px;padding:7px 10px;border-radius:2px;
  border:1px solid rgba(255,255,255,.22);background:transparent;color:#c9ccd3;
  font-size:11px;font-weight:700;white-space:nowrap;cursor:pointer}
.rail button b{font-size:10px;color:var(--gold);font-variant-numeric:tabular-nums}
.rail button[aria-current="true"]{background:var(--accent);border-color:var(--paper);color:#fff}
.rail button[aria-current="true"] b{color:#fff}

/* ---------- modalità lettura verticale ---------- */
.app[data-mode="read"] .deck{position:static;display:block;overflow:visible;padding:68px 0 80px;perspective:none}
.app[data-mode="read"] .sheet{display:block;height:auto;max-width:820px;margin:0 auto 20px;padding:0 12px;scroll-snap-align:none}
.app[data-mode="read"] .page{height:auto;max-height:none;overflow:visible;box-shadow:var(--shadow);border:1.5px solid var(--ink)}
.app[data-mode="read"] .progress{display:none}

/* ---------- riquadro di lettura (modal) ---------- */
.reader-backdrop{position:fixed;inset:0;z-index:100;background:rgba(15,14,12,.72);backdrop-filter:blur(3px);
  display:none;align-items:center;justify-content:center;padding:16px}
.reader-backdrop.open{display:flex}
.reader-modal{width:100%;max-width:620px;max-height:88dvh;overflow-y:auto;background:var(--paper);color:var(--ink);
  border:2px solid var(--ink);box-shadow:0 28px 70px rgba(0,0,0,.55);padding:22px 24px 24px;position:relative}
.reader-top{display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:2px solid var(--ink);
  padding-bottom:8px;margin-bottom:14px;font-family:var(--sans);font-size:10.5px;font-weight:800;letter-spacing:.12em;
  text-transform:uppercase;color:var(--accent)}
.reader-close{width:32px;height:32px;border:1.5px solid var(--ink);background:var(--tint);color:var(--ink);
  font-size:18px;line-height:1;cursor:pointer;display:grid;place-items:center}
.reader-close:hover{background:var(--accent);color:#fff;border-color:var(--accent)}
.reader-title{font-family:var(--serif);font-size:clamp(22px,4.5vw,28px);line-height:1.14;margin:0 0 10px;font-weight:800}
.reader-meta{font-family:var(--sans);font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.08em;
  font-weight:700;margin:0 0 14px}
.reader-sum{font-family:var(--serif);font-size:16.5px;line-height:1.56;margin:0 0 14px}
.reader-why{font-family:var(--sans);font-size:13.5px;line-height:1.45;background:var(--whyBg);color:var(--whyInk);
  padding:10px 12px;border-left:4px solid var(--gold);margin:0 0 18px;font-weight:600}
.reader-actions{display:flex;flex-wrap:wrap;gap:10px;font-family:var(--sans)}

/* ---------- archivio ---------- */
.arch-wrap{max-width:760px;margin:0 auto;padding:74px 16px 40px}
.arch-card{background:var(--paper);border:1.5px solid var(--ink);padding:22px;box-shadow:var(--shadow)}
.arch-list{list-style:none;margin:14px 0 0;padding:0}
.arch-list li{border-top:1px solid var(--line)}
.arch-list a{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 6px}
.arch-list a:hover{background:var(--tint);color:var(--accent)}
.arch-tag{font-family:var(--sans);font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.1em;
  padding:2px 7px;background:var(--ink);color:var(--paper)}

@media (max-width:480px){
  .editionmini{display:none}
  .page-inner{padding:16px 15px 24px}
}
@media (prefers-reduced-motion: reduce){
  .sheet.is-turning .page{animation:none}
  .deck,.progress{scroll-behavior:auto;transition:none}
}
`;

const SEC_COLORS = {
  lissone: "#2563eb",
  monza: "#7c3aed",
  utility: "#d97706",
  lavoro: "#0d9488",
  pizzo: "#0891b2",
  cinema: "#db2777",
  calcio: "#16a34a",
  f1: "#dc2626",
  mercati: "#4f46e5",
  tv: "#ea580c",
  sommario: "#475569",
  copertina: "#9e1b1b",
  chiusura: "#334155",
};

function fmtTime(t) {
  if (!t) return "";
  return String(t).includes("T") ? timeRome(t) : String(t);
}

function changeClass(v) {
  if (v == null) return "";
  return Number(v) >= 0 ? "up" : "down";
}

function attr(s) {
  return escapeHtml(String(s ?? "")).replace(/"/g, "&quot;");
}

function tvList(entries) {
  if (!entries?.length) return "";
  return `<ul class="tv">${entries
    .map((e) => {
      const ch = e.channel
        ? `<span class="ch">${escapeHtml(e.channel)}</span>`
        : `<span class="warn">canale da verificare</span>`;
      const league = e.league ? `<span class="lg">${escapeHtml(e.league)}</span>` : "";
      return `<li><time>${escapeHtml(fmtTime(e.time))}</time><div><div class="ev">${escapeHtml(
        e.event
      )}</div><div class="meta">${ch}${league}</div></div></li>`;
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

function serviceLinks(links) {
  if (!links?.length) return "";
  const cards = links
    .map(
      (link, i) => `<a class="service" href="${attr(link.url)}" target="_blank" rel="noopener">
      <span class="no">${String(i + 1).padStart(2, "0")}</span>
      <span><b>${escapeHtml(link.label)}</b>${link.note ? `<span>${escapeHtml(link.note)}</span>` : ""}</span>
    </a>`
    )
    .join("");
  return `<section class="service-grid"><h4>Sportelli ufficiali · Comune, Provincia, Regione</h4>${cards}</section>`;
}

function sectionBody(sec, skipUrl = "", extraHtml = "") {
  const list = (sec.items || []).filter((it) => it.url !== skipUrl);
  const items = list
    .map(
      (it, i) => `<article class="story" data-n="${String(i + 1).padStart(2, "0")}"
        data-reader="1"
        data-sec="${attr(sec.label)}"
        data-title="${attr(it.title)}"
        data-summary="${attr(it.summary || "")}"
        data-why="${attr(it.why || "")}"
        data-source="${attr(it.source || "")}"
        data-time="${attr(fmtTime(it.time))}"
        data-url="${attr(it.url)}">
      <h3><a href="${attr(it.url)}" target="_blank" rel="noopener">${escapeHtml(it.title)}</a></h3>
      ${it.summary ? `<p class="sum">${escapeHtml(it.summary)}</p>` : ""}
      ${it.why ? `<p class="why">${escapeHtml(it.why)}</p>` : ""}
      <p class="src"><span>${escapeHtml(it.source)}</span>${
        it.time ? `<span class="dot"></span><span>${escapeHtml(fmtTime(it.time))}</span>` : ""
      }<span class="read-cue">Apri scheda ›</span></p>
    </article>`
    )
    .join("");
  const briefs = (sec.briefs || []).length
    ? `<div class="briefs"><h4>In breve</h4><ul>${sec.briefs
        .map(
          (it) =>
            `<li data-reader="1"
              data-sec="${attr(sec.label)} · In breve"
              data-title="${attr(it.title)}"
              data-summary=""
              data-why=""
              data-source="${attr(it.source || "")}"
              data-time="${attr(fmtTime(it.time))}"
              data-url="${attr(it.url)}">
              <a href="${attr(it.url)}" target="_blank" rel="noopener">${escapeHtml(it.title)}</a>
              <span class="b-src">${escapeHtml(it.source)}</span>
            </li>`
        )
        .join("")}</ul></div>`
    : "";
  if (!items && !briefs && !extraHtml) return "";
  return `${extraHtml}${items}${briefs}`;
}

function pageHead(n, label) {
  return `<header class="page-head"><span class="num">Pag. ${String(n).padStart(2, "0")}</span><span class="rule"></span><span>${escapeHtml(
    label
  )}</span></header>`;
}

function pageTitle(title, icon = "", sub = "") {
  return `<h2 class="page-title">${icon ? `<span class="ico" aria-hidden="true">${escapeHtml(icon)}</span>` : ""}${escapeHtml(
    title
  )}</h2>${sub ? `<p class="page-sub">${escapeHtml(sub)}</p>` : ""}`;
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
  var bar = document.querySelector(".progress");
  var modeBtn = document.querySelector(".modebtn");
  var index = 0;

  function mode() { return app.getAttribute("data-mode") === "read" ? "read" : "flip"; }
  function isSpread() { return mode() === "flip" && window.innerWidth >= 1024; }
  function stepSize() { return isSpread() ? 2 : 1; }

  var pages = [].slice.call(document.querySelectorAll(".page"));
  function updateMore() {
    if (mode() !== "flip") {
      pages.forEach(function (p) { p.classList.remove("more"); });
      return;
    }
    pages.forEach(function (p) {
      var rest = p.scrollHeight - p.scrollTop - p.clientHeight;
      p.classList.toggle("more", rest > 10);
    });
  }
  pages.forEach(function (p) { p.addEventListener("scroll", updateMore, { passive: true }); });

  function revealRail() {
    var b = rail[index];
    if (!b) return;
    var pr = rail[0].parentElement.getBoundingClientRect();
    var br = b.getBoundingClientRect();
    if (br.left < pr.left + 10) rail[0].parentElement.scrollLeft += br.left - pr.left - 14;
    else if (br.right > pr.right - 10) rail[0].parentElement.scrollLeft += br.right - pr.right + 14;
  }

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
    if (bar) bar.style.width = ((endIdx + 1) / sheets.length) * 100 + "%";
    revealRail();
  }

  function go(i, smooth) {
    var spread = isSpread();
    i = Math.max(0, Math.min(sheets.length - 1, i));
    if (spread && i % 2 === 1) i = Math.max(0, i - 1);
    var from = index;
    index = i;
    var behavior = smooth === false ? "auto" : "smooth";
    if (mode() === "flip") {
      var sheetW = spread ? deck.clientWidth / 2 : deck.clientWidth;
      deck.scrollTo({ left: i * sheetW, behavior: behavior });
      if (i !== from && behavior !== "auto") {
        [sheets[i], spread ? sheets[i + 1] : null].forEach(function (sh) {
          if (!sh) return;
          sh.classList.remove("is-turning");
          void sh.offsetWidth;
          sh.classList.add("is-turning");
          window.setTimeout(function () { sh.classList.remove("is-turning"); }, 340);
        });
      }
    } else {
      sheets[i].scrollIntoView({ behavior: behavior, block: "start" });
    }
    setUI();
    updateMore();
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
    if (backdrop && backdrop.classList.contains("open")) {
      if (e.key === "Escape") closeReader();
      return;
    }
    var tag = (e.target && e.target.tagName) || "";
    if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
    if (e.key === "ArrowRight") { e.preventDefault(); go(index + stepSize()); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); go(index - stepSize()); }
    else if (e.key === "Home") { e.preventDefault(); go(0); }
    else if (e.key === "End") { e.preventDefault(); go(sheets.length - 1); }
  });

  [].slice.call(document.querySelectorAll("[data-goto]")).forEach(function (el) {
    el.addEventListener("click", function (e) {
      e.preventDefault();
      var id = el.getAttribute("data-goto");
      for (var i = 0; i < sheets.length; i++) {
        if (sheets[i].id === id || sheets[i].querySelector("#" + id)) { go(i); break; }
      }
    });
  });

  function applyMode(m) {
    app.setAttribute("data-mode", m);
    try { localStorage.setItem("gp-mode", m); } catch (e) {}
    if (modeBtn) modeBtn.textContent = m === "read" ? "Sfoglia" : "Leggi";
    window.scrollTo(0, 0);
    if (m === "flip") {
      requestAnimationFrame(function () { go(index, false); });
    } else {
      setUI();
      updateMore();
    }
  }
  if (modeBtn) modeBtn.addEventListener("click", function () {
    applyMode(mode() === "flip" ? "read" : "flip");
  });

  /* ---------- Riquadro di lettura (modal) ---------- */
  var backdrop = document.getElementById("reader-backdrop");
  var rSec = document.getElementById("r-sec");
  var rTitle = document.getElementById("r-title");
  var rMeta = document.getElementById("r-meta");
  var rSum = document.getElementById("r-sum");
  var rWhy = document.getElementById("r-why");
  var rLink = document.getElementById("r-link");
  var rClose = document.getElementById("r-close");

  function openReader(el) {
    if (!backdrop) return;
    rSec.textContent = el.getAttribute("data-sec") || "Notizia";
    rTitle.textContent = el.getAttribute("data-title") || "";
    var src = el.getAttribute("data-source") || "";
    var tm = el.getAttribute("data-time") || "";
    rMeta.textContent = [src, tm].filter(Boolean).join(" · ");
    var sum = el.getAttribute("data-summary") || "";
    rSum.textContent = sum || "Apri l'articolo originale per leggere il testo completo alla fonte.";
    var why = el.getAttribute("data-why") || "";
    if (why) { rWhy.textContent = why; rWhy.style.display = "block"; }
    else { rWhy.style.display = "none"; }
    rLink.href = el.getAttribute("data-url") || "#";
    backdrop.classList.add("open");
    backdrop.setAttribute("aria-hidden", "false");
  }

  function closeReader() {
    if (!backdrop) return;
    backdrop.classList.remove("open");
    backdrop.setAttribute("aria-hidden", "true");
  }

  document.addEventListener("click", function (e) {
    var card = e.target.closest("[data-reader='1']");
    if (!card) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    openReader(card);
  });
  if (rClose) rClose.addEventListener("click", closeReader);
  if (backdrop) backdrop.addEventListener("click", function (e) {
    if (e.target === backdrop) closeReader();
  });

  var saved = null;
  try { saved = localStorage.getItem("gp-mode"); } catch (e) {}
  if (saved) applyMode(saved);

  requestAnimationFrame(function () { go(0, false); updateMore(); });
  window.addEventListener("resize", function () {
    if (mode() === "flip") go(index, false);
    updateMore();
  });
})();
`;

function shell({ title, description, body }) {
  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#cfc7b8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0c0d11" media="(prefers-color-scheme: dark)">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${attr(description)}">
<style>${CSS}</style>
</head>
<body>
${body}
</body>
</html>`;
}

export function renderEdition(data, { editionNumber = 1 } = {}) {
  const slotLabel = data.slotLabel || (data.slot === "sera" ? "Edizione della Sera" : "Edizione del Mattino");
  const pages = [];
  let pageNum = 1;

  // 1. Copertina
  const lead = data.lead || data.sections?.[0]?.items?.[0] || null;
  const w = data.weather;
  const weatherChip =
    w && w.min != null && w.max != null
      ? `<span class="chip">${w.icon || ""} ${escapeHtml(w.place)} ${Math.round(w.min)}°→${Math.round(w.max)}°</span>`
      : "";
  const btc = (data.markets?.crypto || [])[0];
  const btcChip =
    btc?.price != null
      ? `<span class="chip">BTC €${eur(btc.price, 0)} ${btc.change == null ? "" : pct(btc.change)}</span>`
      : "";

  const leadHtml = lead
    ? `<div class="cover-lead" data-reader="1"
        data-sec="Prima Pagina"
        data-title="${attr(lead.title)}"
        data-summary="${attr(lead.summary || "")}"
        data-why="${attr(lead.why || "")}"
        data-source="${attr(lead.source || "")}"
        data-time="${attr(fmtTime(lead.time))}"
        data-url="${attr(lead.url)}">
        <p class="kicker">In apertura</p>
        <h1 class="cover-title">${escapeHtml(lead.title)}</h1>
        ${lead.summary ? `<p class="cover-sum">${escapeHtml(lead.summary)}</p>` : ""}
        ${lead.why ? `<p class="cover-why">${escapeHtml(lead.why)}</p>` : ""}
        <p class="cover-src">${escapeHtml(lead.source || "")} · Clicca per leggere la scheda ›</p>
      </div>`
    : `<h1 class="cover-title">Edizione del ${escapeHtml(data.dateLong || data.date)}</h1>`;

  pages.push({
    id: "copertina",
    label: "Prima",
    icon: "📰",
    html: `<section class="sheet" id="copertina"><div class="page cover" style="--sec:${SEC_COLORS.copertina}">
      <div class="cover-band">
        <div class="cover-meta"><span>N. ${editionNumber}</span><span>${escapeHtml(slotLabel)}</span></div>
        <div class="cover-brand">Il Giornale <em>Personale</em></div>
        <span class="cover-date">${escapeHtml(data.dateLong || data.date)}</span>
      </div>
      <div class="cover-body">
        ${leadHtml}
        <div class="chips">${weatherChip}${btcChip}</div>
        <div class="cover-actions">
          <button class="btn" type="button" data-goto="sommario">Sfoglia il giornale →</button>
          <a class="btn ghost" href="archivio.html">Archivio</a>
        </div>
      </div>
    </div></section>`,
  });
  pageNum++;

  // 2. Sommario
  const tldr = (data.tl_dr || []).length
    ? `<ol class="tldr">${data.tl_dr.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ol>`
    : `<p class="empty">Nessun riassunto disponibile.</p>`;
  const idxLinks = (data.sections || [])
    .filter((s) => (s.items?.length || 0) + (s.briefs?.length || 0) > 0)
    .map(
      (s) =>
        `<a href="#sec-${attr(s.id)}" data-goto="sec-${attr(s.id)}"><span>${escapeHtml(s.icon || "•")}</span><span>${escapeHtml(
          s.label
        )}</span><span class="n">${(s.items?.length || 0) + (s.briefs?.length || 0)}</span></a>`
    )
    .join("");

  pages.push({
    id: "sommario",
    label: "Sommario",
    icon: "📋",
    html: `<section class="sheet" id="sommario"><div class="page" style="--sec:${SEC_COLORS.sommario}"><div class="page-inner">
      ${pageHead(pageNum++, "Sommario")}
      ${pageTitle("In 30 secondi", "📋", "I punti chiave di questa edizione")}
      ${tldr}
      ${idxLinks ? `<h3 class="index-title">Indice delle sezioni</h3><nav class="index">${idxLinks}</nav>` : ""}
      <footer class="folio"><span>Il Giornale Personale</span><span>${escapeHtml(data.dateShort || data.date)}</span></footer>
    </div></div></section>`,
  });

  // 3. Sezioni notizie
  for (const sec of data.sections || []) {
    const extra = sec.id === "utility" ? serviceLinks(data.utilityLinks) : "";
    const content = sectionBody(sec, lead?.url || "", extra);
    if (!content) continue;
    const color = SEC_COLORS[sec.id] || "#9e1b1b";
    pages.push({
      id: `sec-${sec.id}`,
      label: sec.label,
      icon: sec.icon || "📰",
      html: `<section class="sheet" id="sec-${attr(sec.id)}"><div class="page" style="--sec:${color}"><div class="page-inner">
        ${pageHead(pageNum++, sec.label)}
        ${pageTitle(sec.label, sec.icon || "")}
        <div class="flyer-body">${content}</div>
        <footer class="folio"><span>${escapeHtml(sec.label)}</span><span>${escapeHtml(slotLabel)}</span></footer>
      </div></div></section>`,
    });
  }

  // 4. Sport in TV
  const tv = data.tv || {};
  const hasTv = (tv.football?.length || 0) + (tv.f1?.length || 0) + (tv.motogp?.length || 0) > 0;
  if (hasTv) {
    const groups = [
      tv.football?.length ? `<div class="tv-group"><h3>⚽ Calcio</h3>${tvList(tv.football)}</div>` : "",
      tv.f1?.length ? `<div class="tv-group"><h3>🏎️ Formula 1</h3>${tvList(tv.f1)}</div>` : "",
      tv.motogp?.length ? `<div class="tv-group"><h3>🏍️ MotoGP</h3>${tvList(tv.motogp)}</div>` : "",
    ].join("");
    pages.push({
      id: "tv",
      label: "In TV",
      icon: "📺",
      html: `<section class="sheet" id="tv"><div class="page" style="--sec:${SEC_COLORS.tv}"><div class="page-inner">
        ${pageHead(pageNum++, "Sport in TV")}
        ${pageTitle("Oggi in TV", "📺", "Orari e canali in ora italiana")}
        ${groups}
        <footer class="folio"><span>Palinsesto Sport</span><span>${escapeHtml(data.dateShort || data.date)}</span></footer>
      </div></div></section>`,
    });
  }

  // 5. Mercati
  const crypto = data.markets?.crypto || [];
  const etfs = data.markets?.etfs || [];
  if (crypto.length || etfs.length) {
    const perSym = data.drivers?.perSymbol || {};
    const cards = [...crypto, ...etfs].map((m) => marketCard(m, perSym[m.code || m.symbol])).join("");
    const driversHtml = [
      data.drivers?.crypto ? `<p class="drivers"><b>Crypto:</b> ${escapeHtml(data.drivers.crypto)}</p>` : "",
      data.drivers?.etf ? `<p class="drivers"><b>Mercati:</b> ${escapeHtml(data.drivers.etf)}</p>` : "",
    ].join("");
    pages.push({
      id: "mercati",
      label: "Mercati",
      icon: "📈",
      html: `<section class="sheet" id="mercati"><div class="page" style="--sec:${SEC_COLORS.mercati}"><div class="page-inner">
        ${pageHead(pageNum++, "Mercati")}
        ${pageTitle("Mercati & Crypto", "📈", "Quotazioni aggiornate")}
        <div class="mk-grid">${cards}</div>
        ${driversHtml}
        <footer class="folio"><span>Finanza</span><span>${escapeHtml(data.dateShort || data.date)}</span></footer>
      </div></div></section>`,
    });
  }

  // 6. Chiusura / Colophon
  const stats = data.stats || {};
  const warnHtml = (data.warnings || []).length
    ? `<div class="warnbox">${data.warnings.map((x) => escapeHtml(x)).join("<br>")}</div>`
    : "";
  pages.push({
    id: "chiusura",
    label: "Chiusura",
    icon: "🏁",
    html: `<section class="sheet" id="chiusura"><div class="page" style="--sec:${SEC_COLORS.chiusura}"><div class="page-inner">
      ${pageHead(pageNum++, "Colophon")}
      ${pageTitle("Fine edizione", "🏁", `${slotLabel} · N. ${editionNumber}`)}
      <div class="stats">
        <div class="stat"><b>${stats.fetched ?? 0}</b><span>Notizie lette</span></div>
        <div class="stat"><b>${stats.assigned ?? 0}</b><span>Selezionate</span></div>
        <div class="stat"><b>${stats.sourcesOk ?? 0}/${stats.sourcesTotal ?? 0}</b><span>Fonti OK</span></div>
      </div>
      ${warnHtml}
      <p class="fine">Generato automaticamente alle ${escapeHtml(timeRome(data.generatedAt))}.<br>
      <a href="archivio.html" style="text-decoration:underline;color:var(--accent);font-weight:700">Vai all'archivio delle edizioni →</a></p>
      <footer class="folio"><span>Il Giornale Personale</span><span>Fine</span></footer>
    </div></div></section>`,
  });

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
<div class="progress"></div>
<div class="app" data-mode="flip">
  <header class="topbar">
    <a class="brandmini" href="index.html">Giornale<span>.</span></a>
    <span class="editionmini">${escapeHtml(data.dateShort || data.date)} · ${escapeHtml(slotLabel)}</span>
    <div class="nav">
      <button class="icobtn" type="button" data-nav="prev" aria-label="Pagina precedente">‹</button>
      <span class="counter"><b>1</b> / <span>${pages.length}</span></span>
      <button class="icobtn" type="button" data-nav="next" aria-label="Pagina successiva">›</button>
      <button class="modebtn" type="button">Leggi</button>
    </div>
  </header>
  <main class="deck" id="deck">${pages.map((p) => p.html).join("")}</main>
  <nav class="rail" aria-label="Indice pagine">${railButtons}</nav>
</div>
<div class="reader-backdrop" id="reader-backdrop" aria-hidden="true" role="dialog" aria-modal="true">
  <div class="reader-modal">
    <div class="reader-top">
      <span id="r-sec">Notizia</span>
      <button class="reader-close" id="r-close" type="button" aria-label="Chiudi">×</button>
    </div>
    <h2 class="reader-title" id="r-title"></h2>
    <p class="reader-meta" id="r-meta"></p>
    <p class="reader-sum" id="r-sum"></p>
    <p class="reader-why" id="r-why"></p>
    <div class="reader-actions">
      <a class="btn" id="r-link" href="#" target="_blank" rel="noopener">Leggi alla fonte ↗</a>
    </div>
  </div>
</div>
<script>${CLIENT_JS}</script>`;

  return shell({
    title: `Giornale Personale — ${data.dateShort || data.date} (${slotLabel})`,
    description: `Edizione personale del ${data.dateLong || data.date}`,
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
  <a class="brandmini" href="index.html">Giornale<span>.</span></a>
  <span class="editionmini">Archivio edizioni</span>
  <div class="nav"><a class="modebtn" href="index.html" style="display:inline-flex;align-items:center">Ultima edizione</a></div>
</header>
<main class="arch-wrap">
  <div class="arch-card">
    <h1 class="page-title">Archivio</h1>
    <p class="page-sub">${editions.length} edizioni salvate</p>
    <ul class="arch-list">${rows || "<li>Nessuna edizione in archivio.</li>"}</ul>
  </div>
</main>`;
  return shell({ title: "Archivio — Giornale Personale", description: "Archivio delle edizioni", body });
}

export const MANIFEST = JSON.stringify(
  {
    name: "Giornale Personale",
    short_name: "Giornale",
    start_url: "./index.html",
    display: "standalone",
    background_color: "#f9f4e8",
    theme_color: "#171614",
    icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml" }],
  },
  null,
  2
);

export const SERVICE_WORKER = `self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));`;

export const ROBOTS = `User-agent: *\nDisallow: /\n`;

export const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="10" fill="#171614"/>
  <rect x="8" y="10" width="48" height="44" rx="2" fill="#f9f4e8"/>
  <rect x="8" y="10" width="48" height="8" fill="#9e1b1b"/>
  <rect x="14" y="24" width="22" height="5" fill="#171614"/>
  <rect x="14" y="33" width="36" height="3" fill="#5c5850"/>
  <rect x="14" y="40" width="36" height="3" fill="#5c5850"/>
  <rect x="14" y="47" width="24" height="3" fill="#5c5850"/>
</svg>`;
