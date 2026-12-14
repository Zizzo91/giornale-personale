import { escapeHtml, eur, pct, timeRome } from "./lib/text.js";

const CSS = `
:root{
  --desk:#e9e5dc;--paper:#fffdf9;--ink:#14161c;--muted:#6d7280;--line:#e8e3d8;--tint:#f5f1e8;
  --accent:#c2410c;--shadow:0 26px 60px -30px rgba(30,26,16,.55),0 3px 10px rgba(30,26,16,.10);
  --serif:"Iowan Old Style",Georgia,"Times New Roman",serif;
  --sans:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,Helvetica,Arial,sans-serif;
  color-scheme:light;
}
@media (prefers-color-scheme: dark){
  :root{--desk:#07080c;--paper:#12141b;--ink:#eceef4;--muted:#99a1b1;--line:#252a35;--tint:#191d26;
  --accent:#ff8f6b;--shadow:0 26px 60px -26px rgba(0,0,0,.8),0 3px 10px rgba(0,0,0,.45);color-scheme:dark}
}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
html,body{height:100%}
body{margin:0;background:var(--desk);color:var(--ink);font:16px/1.55 var(--sans);
  background-image:radial-gradient(1100px 620px at 50% -12%,color-mix(in srgb,var(--accent) 9%,transparent),transparent 70%);
  background-attachment:fixed}
a{color:inherit;text-decoration:none}
button{font:inherit;color:inherit}
img,svg{max-width:100%}

/* ---------- barra in alto ---------- */
.topbar{position:fixed;top:0;left:0;right:0;height:54px;z-index:30;display:flex;align-items:center;gap:10px;
  padding:0 max(12px,env(safe-area-inset-left));background:color-mix(in srgb,var(--desk) 84%,transparent);
  backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border-bottom:1px solid var(--line)}
.brandmini{font-family:var(--serif);font-weight:700;font-size:16px;letter-spacing:-.015em;white-space:nowrap}
.brandmini span{color:var(--accent)}
.editionmini{font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);white-space:nowrap}
.nav{margin-left:auto;display:flex;align-items:center;gap:6px}
.icobtn{width:34px;height:34px;border-radius:50%;border:1px solid var(--line);background:var(--paper);
  display:grid;place-items:center;font-size:17px;line-height:1;cursor:pointer;transition:transform .15s}
.icobtn:active{transform:scale(.94)}
.icobtn:disabled{opacity:.3}
.counter{font-variant-numeric:tabular-nums;font-size:12px;color:var(--muted);min-width:44px;text-align:center}
.counter b{color:var(--ink)}
.modebtn{height:34px;padding:0 12px;border-radius:999px;border:1px solid var(--line);background:var(--paper);
  font-size:12px;font-weight:600;color:var(--muted);cursor:pointer;white-space:nowrap}
.progress{position:fixed;top:0;left:0;height:2px;width:0;background:var(--accent);z-index:40;transition:width .25s ease}

/* ---------- pagine sfogliabili ---------- */
.app{min-height:100dvh}
.deck{position:fixed;top:54px;left:0;right:0;bottom:64px;display:flex;overflow-x:auto;overflow-y:hidden;
  scroll-snap-type:x mandatory;scroll-behavior:smooth;padding:12px 0;scrollbar-width:none;overscroll-behavior-x:contain}
.deck::-webkit-scrollbar{display:none}
.sheet{flex:0 0 100%;min-width:0;display:flex;justify-content:center;scroll-snap-align:center;
  scroll-snap-stop:always;padding:0 10px}
.page{position:relative;width:100%;max-width:720px;height:100%;overflow-y:auto;overscroll-behavior:contain;
  background-color:var(--paper);background-image:linear-gradient(var(--sec,var(--accent)),var(--sec,var(--accent)));
  background-size:100% 4px;background-repeat:no-repeat;background-position:top left;
  border:1px solid var(--line);border-radius:22px;box-shadow:var(--shadow);padding:20px 18px 30px;
  scrollbar-width:thin}
.page::-webkit-scrollbar{width:0}
.page.more{-webkit-mask-image:linear-gradient(to bottom,#000 calc(100% - 26px),transparent);
  mask-image:linear-gradient(to bottom,#000 calc(100% - 26px),transparent)}

.page-head{display:flex;align-items:center;gap:10px;margin:2px 0 14px;color:var(--muted);
  font-size:10px;letter-spacing:.18em;text-transform:uppercase;font-weight:600}
.page-head .num{font-family:var(--serif);font-size:12px;letter-spacing:.1em;color:var(--sec,var(--accent))}
.page-head .rule{flex:1;height:1px;background:var(--line)}
.page-title{font-family:var(--serif);font-size:clamp(27px,7.4vw,36px);line-height:1.05;margin:0 0 6px;
  letter-spacing:-.022em;font-weight:700}
.page-title .ico{font-size:.78em;margin-right:8px;vertical-align:.03em;filter:saturate(1.1)}
.page-sub{margin:0 0 16px;padding-bottom:12px;border-bottom:1px solid var(--line);color:var(--muted);
  font-size:13px;line-height:1.45}

/* ---------- articoli ---------- */
.story{padding:14px 0;border-top:1px solid var(--line)}
.story:first-of-type{border-top:0;padding-top:2px}
.story h3{font-family:var(--serif);font-size:clamp(19px,4.9vw,23px);line-height:1.2;margin:0 0 7px;
  letter-spacing:-.012em;font-weight:700}
.story p{margin:0 0 8px}
.story .sum{font-size:15px;line-height:1.5;color:color-mix(in srgb,var(--ink) 86%,var(--muted))}
.story .why{font-size:13.5px;color:var(--muted);border-left:2px solid var(--sec,var(--accent));
  padding:2px 0 2px 10px;line-height:1.45}
.story .src{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:10.5px;letter-spacing:.09em;
  text-transform:uppercase;color:var(--muted);margin:0}
.story .src .dot{width:3px;height:3px;border-radius:50%;background:currentColor;opacity:.55}

.briefs{margin-top:16px;padding:14px;border-radius:14px;background:var(--tint)}
.briefs h4{margin:0 0 6px;font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:var(--muted)}
.briefs ul{list-style:none;margin:0;padding:0}
.briefs li{position:relative;padding:8px 0 8px 16px;border-top:1px solid var(--line);font-size:14px;line-height:1.35;font-weight:500}
.briefs li:first-child{border-top:0}
.briefs li::before{content:"";position:absolute;left:0;top:14px;width:6px;height:6px;border-radius:2px;
  background:var(--sec,var(--accent));opacity:.8}
.briefs .b-src{display:block;font-size:10px;letter-spacing:.09em;text-transform:uppercase;color:var(--muted);
  margin-top:3px;font-weight:500}
.empty{color:var(--muted);font-size:14px;margin:4px 0}

/* ---------- copertina ---------- */
.page.cover{padding:0;display:flex;flex-direction:column;overflow-y:auto}
.cover-band{background:linear-gradient(158deg,#0f172a 0%,#1f2937 44%,#7f1d1d 100%);color:#fff;
  padding:22px 22px 24px;border-radius:21px 21px 0 0}
.cover-meta{display:flex;justify-content:space-between;gap:10px;font-size:9.5px;letter-spacing:.18em;
  text-transform:uppercase;opacity:.7}
.cover-brand{font-family:var(--serif);font-size:clamp(36px,11.5vw,60px);line-height:.94;margin:18px 0 14px;
  letter-spacing:-.03em;font-weight:700}
.cover-brand em{display:block;font-style:normal;color:#f7b787}
.cover-date{font-size:12.5px;opacity:.86;letter-spacing:.02em}
.cover-body{display:flex;flex-direction:column;gap:14px;flex:1;padding:20px 20px 24px}
.kicker{font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--sec,var(--accent));
  font-weight:700;margin:0}
.cover-title{font-family:var(--serif);font-size:clamp(26px,7.6vw,40px);line-height:1.04;margin:0;
  letter-spacing:-.024em;font-weight:700}
.cover-sum{font-family:var(--serif);font-size:16.5px;line-height:1.45;margin:0;
  color:color-mix(in srgb,var(--ink) 88%,var(--muted))}
.cover-why{margin:0;font-size:13.5px;color:var(--muted);line-height:1.45}
.cover-src{font-size:10.5px;text-transform:uppercase;letter-spacing:.1em;color:var(--muted);margin:0}
.dataticket{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 10px;border-top:2px solid var(--ink);
  border-bottom:1px solid var(--line);padding:11px 0}
.dataticket .lbl{font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:var(--muted)}
.dataticket .val{font-family:var(--serif);font-size:25px;font-weight:700;line-height:1}
.dataticket .txt{flex:1;min-width:190px;font-size:12.5px;line-height:1.4;color:var(--muted)}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.chip{font-size:11.5px;padding:4px 10px;border-radius:999px;background:var(--tint);border:1px solid var(--line);
  color:var(--muted)}
.cover-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:auto;padding-top:6px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:12px 18px;border-radius:999px;
  background:var(--ink);color:var(--paper);font-size:13.5px;font-weight:600;border:1px solid var(--ink);cursor:pointer}
.btn.ghost{background:transparent;color:var(--ink);border-color:var(--line)}
.btn:active{transform:scale(.985)}
.hint{margin:0;font-size:11.5px;color:var(--muted);display:flex;align-items:center;gap:6px}

/* ---------- sommario ---------- */
.tldr{list-style:none;counter-reset:t;margin:0;padding:0}
.tldr li{counter-increment:t;display:grid;grid-template-columns:30px 1fr;gap:10px;padding:13px 0;
  border-top:1px solid var(--line);font-size:15px;line-height:1.4;font-weight:500}
.tldr li:first-child{border-top:0}
.tldr li::before{content:counter(t,decimal-leading-zero);font-family:var(--serif);font-size:13px;
  color:var(--sec,var(--accent));font-weight:700;padding-top:2px}
.index-title{font-size:10.5px;letter-spacing:.18em;text-transform:uppercase;color:var(--muted);margin:22px 0 9px}
.index{display:grid;grid-template-columns:repeat(auto-fit,minmax(146px,1fr));gap:8px}
.index a{display:flex;align-items:center;gap:9px;padding:11px 12px;border:1px solid var(--line);
  border-radius:12px;font-size:13px;font-weight:600;background:var(--paper)}
.index a .ico{font-size:15px}
.index a .n{margin-left:auto;font-size:10px;color:var(--muted);font-variant-numeric:tabular-nums}

/* ---------- TV ---------- */
.tv-group{margin:0 0 18px}
.tv-group:last-child{margin-bottom:0}
.tv-group h3{display:flex;align-items:center;gap:8px;font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;
  color:var(--muted);margin:0 0 8px;font-weight:700}
.tv{list-style:none;margin:0;padding:0}
.tv li{display:grid;grid-template-columns:52px 1fr;gap:11px;padding:10px 0;border-top:1px solid var(--line);
  align-items:start}
.tv li:first-child{border-top:0}
.tv time{font-variant-numeric:tabular-nums;font-size:12.5px;font-weight:700;background:var(--tint);
  border-radius:9px;padding:4px 0;text-align:center}
.tv .ev{font-weight:600;font-size:14.5px;line-height:1.3}
.tv .meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:5px;font-size:11.5px;color:var(--muted)}
.tv .lg{opacity:.9}
.tv .ch{color:#fff;background:var(--sec,var(--accent));border-radius:999px;padding:2px 9px;
  font-size:10.5px;font-weight:700;letter-spacing:.02em}
.tv .via{font-size:10px;text-transform:uppercase;letter-spacing:.09em;opacity:.75}
.tv-note{color:var(--muted);font-size:12px;margin:12px 0 0;line-height:1.4}
.tv .warn{color:var(--accent);font-size:12px}

/* ---------- mercati ---------- */
.mk-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(142px,1fr));gap:10px;margin-bottom:4px}
.mk{border:1px solid var(--line);border-radius:14px;padding:12px;background:var(--tint)}
.mk-top{display:flex;justify-content:space-between;gap:6px;font-size:11.5px;color:var(--muted);line-height:1.2}
.mk-price{font-family:var(--serif);font-size:22px;font-weight:700;margin:6px 0 4px;font-variant-numeric:tabular-nums}
.chg{font-weight:700;font-size:11.5px;padding:1px 7px;border-radius:999px;
  background:color-mix(in srgb,currentColor 13%,transparent)}
.up{color:#0f9d63}.down{color:#d93a3a}
@media (prefers-color-scheme: dark){.up{color:#3ddc97}.down{color:#ff7b7b}}
.spark{width:100%;height:28px;display:block;margin-top:2px}
.spark path{fill:none;stroke:var(--sec,var(--accent));stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round}
.mk-why{font-size:12px;color:var(--muted);margin:8px 0 0;line-height:1.4}
.drivers{font-size:13px;color:var(--muted);margin:12px 0 0;line-height:1.5}
.drivers b{color:var(--ink)}

/* ---------- chiusura ---------- */
.colophon{display:flex;flex-direction:column;gap:16px}
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}
.stat{border:1px solid var(--line);border-radius:14px;padding:12px;background:var(--tint)}
.stat b{display:block;font-family:var(--serif);font-size:23px;line-height:1.1}
.stat span{font-size:9.5px;color:var(--muted);text-transform:uppercase;letter-spacing:.1em}
.fine{font-size:12px;color:var(--muted);line-height:1.6}
.warnbox{border:1px solid var(--line);border-radius:14px;background:var(--tint);color:var(--muted);
  padding:11px 13px;font-size:12.5px;line-height:1.5}

/* ---------- indice in basso ---------- */
.rail{position:fixed;left:0;right:0;bottom:0;height:64px;z-index:30;display:flex;align-items:center;gap:6px;
  overflow-x:auto;padding:0 max(10px,env(safe-area-inset-left));scrollbar-width:none;
  background:color-mix(in srgb,var(--desk) 88%,transparent);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);
  border-top:1px solid var(--line);-webkit-overflow-scrolling:touch}
.rail::-webkit-scrollbar{display:none}
.rail button{flex:0 0 auto;padding:8px 12px;border-radius:999px;border:1px solid transparent;background:transparent;
  color:var(--muted);font-size:11.5px;font-weight:600;letter-spacing:.01em;white-space:nowrap;cursor:pointer}
.rail button[aria-current="true"]{background:var(--paper);border-color:var(--line);color:var(--ink);
  box-shadow:0 1px 4px rgba(0,0,0,.10)}

/* ---------- modalità lettura (scroll) ---------- */
.app[data-mode="read"] .deck{position:static;display:block;overflow:visible;padding:66px 0 78px;scroll-snap-type:none}
.app[data-mode="read"] .sheet{display:block;height:auto;max-width:744px;margin:0 auto 16px;scroll-snap-align:none}
.app[data-mode="read"] .page{height:auto;max-height:none;overflow:visible}
.app[data-mode="read"] .progress{display:none}

@media (max-width:420px){
  .editionmini{display:none}
  .page{padding:18px 15px 26px}
  .cover-band{padding:20px 18px 22px}
  .cover-body{padding:18px 18px 22px}
}
@media (min-width:900px){
  .page{max-width:680px}
  .deck{padding:18px 0}
  .cover-brand{font-size:56px}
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
  copertina: "#b91c1c",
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

function tvList(entries) {
  if (!entries?.length) return "";
  return `<ul class="tv">${entries
    .map((e) => {
      const ch = e.channel
        ? `<span class="ch">${escapeHtml(e.channel)}</span>`
        : `<span class="warn">canale da verificare</span>`;
      const league = e.league ? `<span class="lg">${escapeHtml(e.league)}</span>` : "";
      const via = e.channelSource ? `<span class="via">${escapeHtml(e.channelSource)}</span>` : "";
      return `<li><time>${escapeHtml(fmtTime(e.time))}</time><div><div class="ev">${escapeHtml(
        e.event
      )}</div><div class="meta">${ch}${league}${via}</div></div></li>`;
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

function sectionBody(sec, skipUrl = "", extraHtml = "") {
  const list = (sec.items || []).filter((it) => it.url !== skipUrl);
  const items = list
    .map(
      (it) => `<article class="story">
      <h3><a href="${escapeHtml(it.url)}" target="_blank" rel="noopener">${escapeHtml(it.title)}</a></h3>
      ${it.summary ? `<p class="sum">${escapeHtml(it.summary)}</p>` : ""}
      ${it.why ? `<p class="why">${escapeHtml(it.why)}</p>` : ""}
      <p class="src"><span>${escapeHtml(it.source)}</span>${
        it.time ? `<span class="dot"></span><span>${escapeHtml(fmtTime(it.time))}</span>` : ""
      }</p>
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
  if (!items && !briefs && !extraHtml) return "";
  return `${extraHtml}${items}${briefs}`;
}

function pageHead(n, label, color) {
  return `<header class="page-head"><span class="num">${String(n).padStart(2, "0")}</span><span class="rule"></span><span>${escapeHtml(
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
  var prev = document.querySelector('[data-nav="prev"]');
  var next = document.querySelector('[data-nav="next"]');
  var bar = document.querySelector(".progress");
  var modeBtn = document.querySelector(".modebtn");
  var index = 0;

  function mode() { return app.getAttribute("data-mode") === "read" ? "read" : "flip"; }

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
    if (counter) counter.textContent = index + 1;
    for (var i = 0; i < rail.length; i++) {
      rail[i].setAttribute("aria-current", i === index ? "true" : "false");
    }
    if (prev) prev.disabled = index === 0;
    if (next) next.disabled = index === sheets.length - 1;
    if (bar) bar.style.width = ((index + 1) / sheets.length) * 100 + "%";
    revealRail();
  }

  function go(i, smooth) {
    i = Math.max(0, Math.min(sheets.length - 1, i));
    index = i;
    var behavior = smooth === false ? "auto" : "smooth";
    if (mode() === "flip") {
      deck.scrollTo({ left: i * deck.clientWidth, behavior: behavior });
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
      var i = Math.round(deck.scrollLeft / Math.max(1, deck.clientWidth));
      if (i !== index) { index = i; setUI(); }
    });
  }, { passive: true });

  if (prev) prev.addEventListener("click", function () { go(index - 1); });
  if (next) next.addEventListener("click", function () { go(index + 1); });
  rail.forEach(function (b, i) { b.addEventListener("click", function () { go(i); }); });

  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) || "";
    if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
    if (e.key === "ArrowRight") { e.preventDefault(); go(index + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); go(index - 1); }
    else if (e.key === "Home") { e.preventDefault(); go(0); }
    else if (e.key === "End") { e.preventDefault(); go(sheets.length - 1); }
  });

  [].slice.call(document.querySelectorAll("[data-goto]")).forEach(function (el) {
    el.addEventListener("click", function (e) {
      e.preventDefault();
      var id = el.getAttribute("data-goto");
      for (var i = 0; i < sheets.length; i++) {
        if (sheets[i].id === id || sheets[i].querySelector('#' + id)) { go(i); break; }
      }
    });
  });

  function applyMode(m) {
    app.setAttribute("data-mode", m);
    try { localStorage.setItem("gp-mode", m); } catch (e) {}
    if (modeBtn) modeBtn.textContent = m === "read" ? "Sfoglia" : "Leggi";
    window.scrollTo(0, 0);
    if (m === "flip") {
      requestAnimationFrame(function () {
        deck.scrollLeft = index * deck.clientWidth;
        setUI();
        updateMore();
      });
    } else {
      updateMore();
    }
  }

  if (modeBtn) modeBtn.addEventListener("click", function () {
    applyMode(mode() === "flip" ? "read" : "flip");
  });

  var saved = null;
  try { saved = localStorage.getItem("gp-mode"); } catch (e) {}
  if (saved) applyMode(saved);

  var hash = (location.hash || "").replace("#", "");
  var start = 0;
  if (hash) {
    for (var h = 0; h < sheets.length; h++) {
      if (sheets[h].id === hash || sheets[h].querySelector('#' + hash)) { start = h; break; }
    }
  }
  requestAnimationFrame(function () { go(start, false); updateMore(); });
  window.setTimeout(updateMore, 400);

  window.addEventListener("resize", function () {
    if (mode() === "flip") deck.scrollLeft = index * deck.clientWidth;
    updateMore();
  });
})();
`;

function shell({ title, description, siteUrl, body, head = "" }) {
  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#e9e5dc" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#07080c" media="(prefers-color-scheme: dark)">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
${siteUrl ? `<link rel="canonical" href="${escapeHtml(siteUrl)}">` : ""}
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<style>${CSS}</style>
${head}
</head>
<body>
${body}
<script>${CLIENT_JS}</script>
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
      ? `<span class="chip">${escapeHtml(data.weather.icon)} ${escapeHtml(data.weather.place)} ${Math.round(
          data.weather.min
        )}°–${Math.round(data.weather.max)}° · ${data.weather.rain ?? 0}% pioggia</span>`
      : "";

  const mkCards = [...(data.markets?.crypto || []), ...(data.markets?.etfs || [])];
  const perSymbol = data.drivers?.perSymbol || {};
  const whyFor = (m) => {
    const keys = [m.code, m.short, m.symbol].filter(Boolean).map((k) => String(k).toUpperCase());
    for (const k of keys) if (perSymbol[k]) return perSymbol[k];
    return "";
  };
  const genericDrivers =
    !Object.keys(perSymbol).length && (data.drivers?.crypto || data.drivers?.etf)
      ? `<p class="drivers">${data.drivers.crypto ? `<b>Crypto:</b> ${escapeHtml(data.drivers.crypto)}` : ""}${
          data.drivers.crypto && data.drivers.etf ? "<br>" : ""
        }${data.drivers.etf ? `<b>ETF:</b> ${escapeHtml(data.drivers.etf)}` : ""}</p>`
      : "";

  const movers = mkCards.filter((m) => m.change != null);
  const topMover = movers.length
    ? [...movers].sort((a, b) => Math.abs(b.change) - Math.abs(a.change))[0]
    : null;
  const topWhy = topMover ? whyFor(topMover) : "";

  // ---------- copertina ----------
  const leadBand = data.lead?.url
    ? `<p class="kicker">Il fatto del giorno · ${escapeHtml(data.lead.section || "")}</p>
    <h1 class="cover-title"><a href="${escapeHtml(data.lead.url)}" target="_blank" rel="noopener">${escapeHtml(
        data.lead.title
      )}</a></h1>
    ${data.lead.summary ? `<p class="cover-sum">${escapeHtml(data.lead.summary)}</p>` : ""}
    ${data.lead.why ? `<p class="cover-why">${escapeHtml(data.lead.why)}</p>` : ""}
    <p class="cover-src">${escapeHtml(data.lead.source || "")}</p>`
    : `<h1 class="cover-title">${escapeHtml(data.dateLong)}</h1>`;

  const coverContent = `<div class="cover-band">
      <div class="cover-meta"><span>Quotidiano personale</span><span>Edizione n. ${escapeHtml(
        String(editionNumber)
      )}</span></div>
      <div class="cover-brand">Giornale<em>Personale</em></div>
      <div class="cover-date">${escapeHtml(data.dateLong)} · ore ${escapeHtml(timeRome(data.generatedAt))}</div>
    </div>
    <div class="cover-body">
      ${leadBand}
      ${
        topMover
          ? `<div class="dataticket">
        <span class="lbl">Il dato</span>
        <span class="val">${escapeHtml(topMover.code || topMover.short || topMover.label || "")} <span class="${changeClass(
              topMover.change
            )}">${pct(topMover.change)}</span></span>
        <span class="txt">${escapeHtml(
          topWhy || `${topMover.label || "Mercato"} si muove tra i principali riferimenti della giornata.`
        )}</span>
      </div>`
          : ""
      }
      ${weather ? `<div class="chips">${weather}</div>` : ""}
      <div class="cover-actions">
        <a class="btn" href="#sommario" data-goto="sommario">Sfoglia l’edizione →</a>
        <a class="btn ghost" href="archivio.html">Archivio</a>
      </div>
      <p class="hint">Scorri a destra o usa le frecce · ${data.sections?.length || 0} sezioni</p>
    </div>`;

  const pages = [];
  pages.push({ id: "copertina", label: "Copertina", icon: "📰", cls: "cover", content: coverContent });

  const sommarioPage = { id: "sommario", label: "Sommario", icon: "🗂️", content: "" };
  pages.push(sommarioPage);

  const allSections = data.sections || [];
  const cut = allSections.findIndex((s) => s.id === "calcio");
  const before = cut >= 0 ? allSections.slice(0, cut) : allSections;
  const after = cut >= 0 ? allSections.slice(cut) : [];

  const addSection = (s) => {
    const extra =
      s.id === "mercati" && mkCards.length
        ? `<div class="mk-grid">${mkCards.map((m) => marketCard(m, whyFor(m))).join("")}</div>${genericDrivers}`
        : "";
    const content = sectionBody(s, data.lead?.url, extra);
    if (!content) return;
    pages.push({
      id: s.id,
      label: s.label,
      icon: s.icon || "•",
      color: SEC_COLORS[s.id],
      title:
        s.id === "mercati"
          ? pageTitle("Mercati", s.icon, "Bitcoin ed ETF seguiti, con il motivo del movimento")
          : pageTitle(s.label, s.icon, ""),
      content,
    });
  };
  before.forEach(addSection);

  // ---------- TV ----------
  const tvBlocks = [
    data.tv?.football?.length ? `<div class="tv-group"><h3>⚽ Calcio</h3>${tvList(data.tv.football)}</div>` : "",
    data.tv?.f1?.length ? `<div class="tv-group"><h3>🏎️ F1</h3>${tvList(data.tv.f1)}</div>` : "",
    data.tv?.motogp?.length ? `<div class="tv-group"><h3>🏍️ MotoGP</h3>${tvList(data.tv.motogp)}</div>` : "",
  ].join("");
  const skyOnNow = [...(data.tv?.football || []), ...(data.tv?.f1 || []), ...(data.tv?.motogp || [])].some((e) =>
    /sky sport/i.test(e.channel || "")
  );
  if (tvBlocks) {
    pages.push({
      id: "tv",
      label: "Oggi in TV",
      icon: "📺",
      color: SEC_COLORS.tv,
      title: pageTitle("Oggi in TV", "📺", "Orari e canali verificati sul palinsesto del giorno"),
      content: `${tvBlocks}${
        skyOnNow
          ? `<p class="tv-note">I canali Sky Sport sono disponibili anche in streaming su NOW.</p>`
          : ""
      }`,
    });
  }
  after.forEach(addSection);

  // ---------- sommario ----------
  const tldr = (data.tl_dr || []).length
    ? `<ol class="tldr">${data.tl_dr.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ol>`
    : "";
  const indexPages = pages.filter((p) => !["copertina", "sommario", "chiusura"].includes(p.id));
  sommarioPage.content = `${pageTitle("In 30 secondi", "⏱️", "Quello che serve sapere, poi le sezioni")}
    ${tldr}
    <p class="index-title">Indice dell’edizione</p>
    <div class="index">${indexPages
      .map(
        (p) =>
          `<a href="#${escapeHtml(p.id)}" data-goto="${escapeHtml(p.id)}"><span class="ico" aria-hidden="true">${escapeHtml(
            p.icon || "•"
          )}</span>${escapeHtml(p.label)}<span class="n">${String(pages.indexOf(p) + 1).padStart(2, "0")}</span></a>`
      )
      .join("")}</div>`;

  // ---------- chiusura ----------
  const stats = data.stats || {};
  const llm = data.llm ? `${data.llm.provider}/${data.llm.model}` : "nessuna IA";
  const warnings = (data.warnings || []).length
    ? `<div class="warnbox">${data.warnings.map(escapeHtml).join("<br>")}</div>`
    : "";
  pages.push({
    id: "chiusura",
    label: "Chiusura",
    icon: "🗞️",
    color: SEC_COLORS.chiusura,
    title: pageTitle("Chiusura", "🗞️", "Com’è nata questa edizione"),
    content: `<div class="colophon">
      ${warnings}
      <div class="stats">
        <div class="stat"><b>${stats.sourcesOk ?? 0}/${stats.sourcesTotal ?? 0}</b><span>fonti</span></div>
        <div class="stat"><b>${stats.fetched ?? 0}</b><span>notizie lette</span></div>
        <div class="stat"><b>${stats.assigned ?? 0}</b><span>selezionate</span></div>
      </div>
      <p class="fine">Edizione del ${escapeHtml(data.date)}, generata alle ${escapeHtml(
        timeRome(data.generatedAt)
      )} con ${escapeHtml(llm)}.<br>
      Contenuti riassunti da fonti pubbliche: i diritti restano dei rispettivi editori. Nessun link o dato è inventato.</p>
      <div class="cover-actions">
        <a class="btn" href="archivio.html">Tutte le edizioni</a>
        <a class="btn ghost" href="#" data-goto="copertina">Torna alla copertina</a>
      </div>
    </div>`,
  });

  const sheets = pages
    .map((p, i) => {
      const color = p.color || SEC_COLORS[p.id] || "var(--accent)";
      return `<section class="sheet" id="${escapeHtml(p.id)}" aria-label="${escapeHtml(p.label)}">
  <div class="page${p.cls ? ` ${escapeHtml(p.cls)}` : ""}" style="--sec:${color}">
    ${p.cls === "cover" ? "" : pageHead(i + 1, p.label, color)}
    ${p.title || ""}
    ${p.content}
  </div>
</section>`;
    })
    .join("");

  const rail = pages
    .map(
      (p, i) =>
        `<button type="button" data-page="${i + 1}"${
          i === 0 ? ' aria-current="true"' : ""
        }>${escapeHtml(p.label)}</button>`
    )
    .join("");

  const body = `<div class="app" data-mode="flip">
  <div class="progress" aria-hidden="true"></div>
  <header class="topbar">
    <a class="brandmini" href="index.html">Giornale<span>.</span></a>
    <span class="editionmini">Ed. ${escapeHtml(String(editionNumber))} · ${escapeHtml(data.dateLong)}</span>
    <div class="nav">
      <button class="icobtn" type="button" data-nav="prev" aria-label="Pagina precedente" disabled>‹</button>
      <span class="counter"><b>1</b>/${pages.length}</span>
      <button class="icobtn" type="button" data-nav="next" aria-label="Pagina successiva">›</button>
      <button class="modebtn" type="button">Leggi</button>
    </div>
  </header>
  <main class="deck" id="deck">${sheets}</main>
  <nav class="rail" aria-label="Indice delle pagine">${rail}</nav>
</div>`;

  return shell({ title, description, siteUrl, body });
}

export function renderArchive(editions, { siteUrl = "" } = {}) {
  const cards = editions
    .map((e) => {
      const first = (e.tl_dr || [])[0] || "";
      return `<a class="arc-card" href="${escapeHtml(e.date)}.html">
      <span class="arc-date">${escapeHtml(e.dateLong)}</span>
      ${first ? `<span class="arc-title">${escapeHtml(first)}</span>` : ""}
      <span class="arc-open">Apri l’edizione →</span>
    </a>`;
    })
    .join("");
  const body = `<div class="app" data-mode="read">
  <header class="topbar">
    <a class="brandmini" href="index.html">Giornale<span>.</span></a>
    <span class="editionmini">Archivio</span>
    <div class="nav"><a class="modebtn" href="index.html">Edizione di oggi</a></div>
  </header>
  <main class="deck">
    <section class="sheet">
      <div class="page" style="--sec:var(--accent)">
        ${pageHead(1, "Archivio", "")}
        <h2 class="page-title"><span class="ico" aria-hidden="true">🗂️</span>Archivio</h2>
        <p class="page-sub">${editions.length} edizioni disponibili</p>
        <div class="arc-list">${cards || '<p class="empty">Nessuna edizione archiviata.</p>'}</div>
      </div>
    </section>
  </main>
</div>`;
  const head = `<style>
.arc-list{display:flex;flex-direction:column;gap:10px}
.arc-card{display:flex;flex-direction:column;gap:6px;padding:15px 16px;border:1px solid var(--line);
  border-radius:16px;background:var(--tint);transition:transform .15s}
.arc-card:active{transform:scale(.99)}
.arc-date{font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted)}
.arc-title{font-family:var(--serif);font-size:19px;line-height:1.25;font-weight:700;letter-spacing:-.01em}
.arc-open{font-size:12px;font-weight:600;color:var(--accent)}
</style>`;
  return shell({
    title: "Archivio — Giornale personale",
    description: `Archivio delle edizioni del giornale personale (${editions.length}).`,
    siteUrl,
    body,
    head,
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
    background_color: "#e9e5dc",
    theme_color: "#e9e5dc",
    icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  },
  null,
  2
);

export const SERVICE_WORKER = `const CACHE = "giornale-v3";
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
<rect width="512" height="512" rx="112" fill="#101218"/>
<rect x="76" y="96" width="360" height="320" rx="26" fill="#fffdf9"/>
<rect x="76" y="96" width="360" height="52" rx="26" fill="#7f1d1d"/>
<rect x="76" y="122" width="360" height="26" fill="#7f1d1d"/>
<rect x="108" y="178" width="196" height="26" rx="6" fill="#14161c"/>
<rect x="108" y="218" width="296" height="12" rx="6" fill="#c9c3b4"/>
<rect x="108" y="242" width="296" height="12" rx="6" fill="#c9c3b4"/>
<rect x="108" y="266" width="220" height="12" rx="6" fill="#c9c3b4"/>
<rect x="108" y="304" width="132" height="76" rx="10" fill="#c2410c"/>
<rect x="254" y="304" width="150" height="12" rx="6" fill="#c9c3b4"/>
<rect x="254" y="326" width="150" height="12" rx="6" fill="#c9c3b4"/>
<rect x="254" y="348" width="104" height="12" rx="6" fill="#c9c3b4"/>
</svg>`;
