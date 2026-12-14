#!/usr/bin/env node
// Orologio del giornale: fa uscire l'edizione alle 07:25 di Roma.
//
// GitHub esegue i cron `schedule` con molte ore di ritardo (sul nostro repo
// 12-16h), quindi l'ora del cron non è affidabile. Questo script guarda l'ora
// reale di Roma e:
//   - se è il momento        -> plan=run      (il workflow pubblica)
//   - se l'edizione esiste   -> plan=skip
//   - se manca poco          -> aspetta lui (a blocchi, con log ogni 30')
//   - se manca troppo tempo  -> plan=handoff  (il workflow avvia un altro run)
//
// Il job ha un tetto di 6 ore: lo script aspetta al massimo GIORNALE_BUDGET
// minuti (default 330) e poi passa il turno, così la catena si riallinea da
// sola all'orario giusto senza dipendere dalla puntualità dei cron.
//
// Solo selettore: non tocca i dati. Testabile a freddo con GIORNALE_NOW.

import fs from "node:fs";
import path from "node:path";

const ROME = "Europe/Rome";

function parseHHMM(value) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(value ?? "").trim());
  if (!m) return null;
  const h = Number(m[1]);
  const mi = Number(m[2]);
  if (h > 23 || mi > 59) return null;
  return { h, m: mi };
}

// Quando deve uscire l'edizione (override solo per i test).
const TARGET = parseHHMM(process.env.GIORNALE_TARGET) ?? { h: 7, m: 25 };
// Tolleranza attorno al target: 10' prima, 2h05 dopo.
const WINDOW = { before: 10 * 60000, after: 125 * 60000 };
const DEFAULT_BUDGET_MIN = 330; // sotto il tetto di 360' per job
const DEFAULT_HORIZON_MIN = 1140; // 19h: oltre, un anello della catena si ferma
const LOG_EVERY_MS = 30 * 60 * 1000;
const RUN_TOLERANCE_MS = 60 * 1000;
// Un run del cron "semina" la catena; gli anelli (workflow_dispatch mode=chain)
// si fermano se manca più di questo tempo, per non girare a vuoto.
const isSeed = (process.env.GIORNALE_EVENT ?? "schedule") === "schedule";
const horizonMs = Number(process.env.GIORNALE_HORIZON ?? DEFAULT_HORIZON_MIN) * 60000;

const formatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: ROME,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

function romeParts(ms) {
  const p = Object.fromEntries(
    formatter.formatToParts(new Date(ms)).map((x) => [x.type, x.value]),
  );
  return {
    y: Number(p.year),
    mo: Number(p.month),
    d: Number(p.day),
    h: Number(p.hour) % 24,
    mi: Number(p.minute),
    s: Number(p.second),
  };
}

// Ora di Roma "letta" come se fosse UTC: serve per ricavare l'offset reale.
function romeWallMs(ms) {
  const p = romeParts(ms);
  return Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s);
}

function offsetAt(ms) {
  return romeWallMs(ms) - ms;
}

// Istante (epoch) di una certa ora di Roma, ora legale inclusa.
function romeInstant(y, mo, d, h, mi) {
  const wall = Date.UTC(y, mo - 1, d, h, mi, 0, 0);
  return wall - offsetAt(wall - offsetAt(wall));
}

function addDays({ y, mo, d }, days) {
  const dt = new Date(Date.UTC(y, mo - 1, d + days));
  return { y: dt.getUTCFullYear(), mo: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}

const pad = (n) => String(n).padStart(2, "0");

function clock(ms) {
  const p = romeParts(ms);
  return `${pad(p.h)}:${pad(p.mi)}`;
}

function human(ms) {
  const h = Math.floor(ms / 3600000);
  const m = Math.round((ms % 3600000) / 60000);
  return h > 0 ? `${h}h${pad(m)}` : `${m}m`;
}

function decide(now, { budgetMs, isSeed }) {
  const p = romeParts(now);
  const dateStr = `${p.y}-${pad(p.mo)}-${pad(p.d)}`;
  const today = { y: p.y, mo: p.mo, d: p.d };
  const dataDir = process.env.GIORNALE_DATA_DIR ?? "data";
  const manual = (process.env.GIORNALE_MODE ?? "chain") === "manual";
  const at = `Roma ${clock(now)}`;

  if (manual) return { plan: "run", dateStr, message: `${at}: avvio manuale, pubblico subito.` };

  const existsToday = fs.existsSync(path.join(dataDir, `${dateStr}.json`));
  const targetToday = romeInstant(today.y, today.mo, today.d, TARGET.h, TARGET.m);
  const windowStart = targetToday - WINDOW.before;
  const windowEnd = targetToday + WINDOW.after;

  // Arrivo in ritardo ma ancora in mattinata: pubblico subito.
  if (!existsToday && now >= windowStart && now <= windowEnd) {
    return { plan: "run", dateStr, message: `${at}: sono nella finestra del mattino, pubblico.` };
  }

  // Prossimo traguardo: oggi se non è ancora passato, altrimenti domani.
  const useToday = !existsToday && now < windowStart;
  const day = useToday ? today : addDays(today, 1);
  const target = romeInstant(day.y, day.mo, day.d, TARGET.h, TARGET.m);
  const remaining = target - now;
  const when = `${pad(TARGET.h)}:${pad(TARGET.m)} del ${day.y}-${pad(day.mo)}-${pad(day.d)}`;

  if (remaining <= RUN_TOLERANCE_MS) {
    return { plan: "run", dateStr, message: `${at}: è l'ora (${when}), pubblico.` };
  }

  // Un run lanciato dal cron "semina" la catena: aspetta lui. Gli anelli
  // successivi si fermano se manca troppo tempo, così la catena non gira a vuoto.
  if (!isSeed && remaining > horizonMs) {
    const why = existsToday ? `l'edizione di oggi (${dateStr}) è già uscita` : "è troppo presto";
    return {
      plan: "skip",
      dateStr,
      message: `${at}: ${why}, e per ${when} mancano ${human(remaining)}: mi fermo qui.`,
    };
  }

  return {
    plan: "wait",
    dateStr,
    waitMs: remaining,
    message: `${at}: mancano ${human(remaining)} alle ${when}.`,
  };
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const frozen = process.env.GIORNALE_NOW ? Date.parse(process.env.GIORNALE_NOW) : null;
  if (frozen !== null && Number.isNaN(frozen)) {
    throw new Error(`GIORNALE_NOW non valido: ${process.env.GIORNALE_NOW}`);
  }
  const pseudo = frozen !== null; // test a freddo: non aspetta davvero
  const budgetMs = Number(process.env.GIORNALE_BUDGET ?? DEFAULT_BUDGET_MIN) * 60000;

  let elapsed = 0;
  const nowMs = () => (pseudo ? frozen + elapsed : Date.now());
  const opts = { budgetMs, isSeed };

  let decision = decide(nowMs(), opts);
  let gaveUp = false; // tempo del job esaurito

  while (decision.plan === "wait") {
    const left = budgetMs - elapsed;
    if (left <= 0) {
      gaveUp = true;
      break;
    }
    const chunk = Math.min(decision.waitMs, left);
    console.log(`[orologio] ${decision.message} Dormo ${human(chunk)} (in blocchi).`);

    let toSleep = chunk;
    while (toSleep > 0) {
      const step = Math.min(toSleep, LOG_EVERY_MS);
      if (!pseudo) await sleep(step);
      toSleep -= step;
      elapsed += step;
      if (toSleep > 0) {
        console.log(`[orologio] sveglia: mancano ${human(toSleep)} al momento di pubblicare.`);
      }
    }
    decision = decide(nowMs(), opts);
  }

  let plan = decision.plan;
  let message = decision.message;
  if (gaveUp) {
    plan = "handoff";
    message = `Roma ${clock(nowMs())}: usato tutto il tempo del job, passo il turno a un altro run.`;
  }

  const outputs = { plan, date: decision.dateStr, message };
  for (const [k, v] of Object.entries(outputs)) console.log(`[orologio] ${k}: ${v}`);
  if (plan === "run" || plan === "handoff" || plan === "skip") {
    console.log(`::notice::${message}`);
  }
  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(
      process.env.GITHUB_OUTPUT,
      Object.entries(outputs).map(([k, v]) => `${k}=${v}`).join("\n") + "\n",
    );
  }

  // In handoff il workflow avvia un altro run: deve essere un esito "buono".
  process.exitCode = 0;
}

await main();
