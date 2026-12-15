#!/usr/bin/env node
// Orologio del giornale: fa uscire l'edizione alle 07:25 di Roma.
//
// GitHub esegue i cron `schedule` con ritardi imprevedibili (sul nostro repo
// anche 12-16h). Per questo il workflow gira spesso (ogni 30 min): ogni run
// controlla l'ora reale di Roma e decide.
//   - dentro la finestra del mattino e nessuna edizione -> plan=run
//   - altrimenti -> plan=skip
// Niente attese, niente catene: un run veloce che esce subito. Il check su
// data/YYYY-MM-DD.json evita doppi invii.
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
// Finestra di pubblicazione: 07:15–12:30 ora Roma.
// Larga apposta: i cron GitHub possono arrivare in ritardo.
const WINDOW = { before: 10 * 60000, after: 305 * 60000 };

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

const pad = (n) => String(n).padStart(2, "0");

function clock(ms) {
  const p = romeParts(ms);
  return `${pad(p.h)}:${pad(p.mi)}`;
}

function decide(now) {
  const p = romeParts(now);
  const dateStr = `${p.y}-${pad(p.mo)}-${pad(p.d)}`;
  const today = { y: p.y, mo: p.mo, d: p.d };
  const dataDir = process.env.GIORNALE_DATA_DIR ?? "data";
  const manual = process.env.GIORNALE_MODE === "manual";
  const at = `Roma ${clock(now)}`;

  const targetToday = romeInstant(today.y, today.mo, today.d, TARGET.h, TARGET.m);
  const windowStart = targetToday - WINDOW.before;
  const windowEnd = targetToday + WINDOW.after;
  const existsToday = fs.existsSync(path.join(dataDir, `${dateStr}.json`));

  if (manual) {
    if (existsToday) return { plan: "skip", dateStr, message: `${at}: avvio manuale, ma ${dateStr} è già uscita; salto per non inviare doppioni.` };
    return { plan: "run", dateStr, message: `${at}: avvio manuale, pubblico subito.` };
  }

  if (existsToday) {
    return { plan: "skip", dateStr, message: `${at}: edizione ${dateStr} già presente, niente da fare.` };
  }

  if (now >= windowStart && now <= windowEnd) {
    return { plan: "run", dateStr, message: `${at}: sono nella finestra del mattino, pubblico.` };
  }

  if (now < windowStart) {
    return { plan: "skip", dateStr, message: `${at}: troppo presto (finestra dalle 07:15 Roma). Riprovo al prossimo cron.` };
  }

  return { plan: "skip", dateStr, message: `${at}: finestra del mattino già passata per oggi. Riprovo domani.` };
}

function main() {
  const frozen = process.env.GIORNALE_NOW ? Date.parse(process.env.GIORNALE_NOW) : null;
  if (frozen !== null && Number.isNaN(frozen)) {
    throw new Error(`GIORNALE_NOW non valido: ${process.env.GIORNALE_NOW}`);
  }
  const now = frozen ?? Date.now();
  const decision = decide(now);

  const outputs = { plan: decision.plan, date: decision.dateStr, message: decision.message };
  for (const [k, v] of Object.entries(outputs)) console.log(`[orologio] ${k}: ${v}`);
  console.log(`::notice::${decision.message}`);
  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(
      process.env.GITHUB_OUTPUT,
      Object.entries(outputs).map(([k, v]) => `${k}=${v}`).join("\n") + "\n",
    );
  }
}

main();
