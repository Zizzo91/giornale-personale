import { escapeHtml, eur, pct, timeRome } from "./lib/text.js";

function fmtTime(t) {
  if (!t) return "";
  return String(t).includes("T") ? timeRome(t) : String(t);
}

function marketLine(data) {
  const btc = (data.markets?.crypto || [])[0];
  const etfs = data.markets?.etfs || [];
  const parts = [];
  if (btc?.price != null) {
    parts.push(`${btc.code || "BTC"} €${eur(btc.price, 0)} ${btc.change == null ? "" : `(${pct(btc.change)})`}`);
  }
  const etfPart = etfs
    .filter((e) => e.price != null)
    .slice(0, 3)
    .map((e) => `${e.short} ${pct(e.change)}`)
    .join(" · ");
  if (etfPart) parts.push(etfPart);
  return parts.join(" · ");
}

function tvLines(list, max) {
  return (list || [])
    .slice(0, max)
    .map((e) => {
      const ch = e.channel ? ` · ${escapeHtml(e.channel)}` : "";
      return `· ${escapeHtml(fmtTime(e.time))} ${escapeHtml(e.event)}${ch}`;
    })
    .join("\n");
}

function cap(s = "") {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function buildMessage(data, { siteUrl = "", userName = "Simone" } = {}) {
  const isEvening = data.slot === "sera";
  const greeting = isEvening ? `🌙 <b>Buonasera ${escapeHtml(userName)}</b>` : `☕ <b>Buongiorno ${escapeHtml(userName)}</b>`;
  const slotTag = isEvening ? "Edizione della Sera" : "Edizione del Mattino";
  const lines = [];
  lines.push(
    `${greeting} — ${escapeHtml(cap(data.dateShort || data.dateLong))} (${slotTag})`
  );

  const w = data.weather;
  if (w && w.min != null && w.max != null) {
    lines.push(
      `${w.icon} ${escapeHtml(w.place)} ${Math.round(w.min)}°→${Math.round(w.max)}° · ${
        w.rain ?? 0
      }% pioggia`
    );
  }
  const mk = marketLine(data);
  if (mk) lines.push(mk);
  const btcWhy = data.drivers?.perSymbol?.BTC || data.drivers?.crypto;
  if (btcWhy) lines.push(`↳ ${escapeHtml(btcWhy)}`);

  const fb = tvLines(data.tv?.football, 6);
  const f1 = tvLines(data.tv?.f1, 4);
  const mg = tvLines(data.tv?.motogp, 3);
  if (fb || f1 || mg) {
    lines.push("");
    if (fb) lines.push(`⚽ <b>Oggi in TV</b>\n${fb}`);
    if (f1) lines.push(`🏎️ <b>F1</b>\n${f1}`);
    if (mg) lines.push(`🏍️ <b>MotoGP</b>\n${mg}`);
  }

  if (data.tl_dr?.length) {
    lines.push("");
    lines.push("📰 <b>In 30 secondi</b>");
    lines.push(data.tl_dr.slice(0, 5).map((t, i) => `${i + 1}. ${escapeHtml(t)}`).join("\n"));
  }

  const slug = data.editionId || data.date;
  const link = siteUrl ? `${siteUrl}${slug}.html` : "";
  if (link) {
    lines.push("");
    lines.push(`👉 <a href="${escapeHtml(link)}">Sfoglia l'edizione completa</a>`);
  }

  let msg = lines.join("\n");
  if (msg.length > 4000) msg = `${msg.slice(0, 3950).trimEnd()}…`;
  return msg;
}

export async function sendTelegram({ token, chatId, html }) {
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: html,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    }),
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* ignore */
  }
  if (!res.ok || !json?.ok) {
    throw new Error(json?.description || `Telegram HTTP ${res.status}`);
  }
  return json.result;
}
