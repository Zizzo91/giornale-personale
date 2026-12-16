#!/usr/bin/env node
// Orologio del giornale: due edizioni al giorno in ora di Roma.
//   - Mattina: target 07:30 (finestra 07:15–18:59) -> data/YYYY-MM-DD-mattina.json
//   - Sera:    target 19:30 (finestra 19:15–23:59) -> data/YYYY-MM-DD-sera.json
//
// Finestre ampie per assorbire eventuali ritardi del cron di GitHub Actions.
// In modalità manuale (`workflow_dispatch`) pubblica sempre lo slot corrente.

import fs from "node:fs";
import path from "node:path";

const ROME = "Europe/Rome";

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

const pad = (n) => String(n).padStart(2, "0");

function editionExists(dataDir, dateStr, slot) {
  if (fs.existsSync(path.join(dataDir, `${dateStr}-${slot}.json`))) return true;
  if (slot === "mattina" && fs.existsSync(path.join(dataDir, `${dateStr}.json`))) return true;
  return false;
}

function decide(now) {
  const p = romeParts(now);
  const dateStr = `${p.y}-${pad(p.mo)}-${pad(p.d)}`;
  const mins = p.h * 60 + p.mi;
  const dataDir = process.env.GIORNALE_DATA_DIR ?? "data";
  const manual = process.env.GIORNALE_MODE === "manual";
  const at = `Roma ${pad(p.h)}:${pad(p.mi)}`;

  const currentSlot = mins >= 19 * 60 ? "sera" : "mattina";
  const currentEditionId = `${dateStr}-${currentSlot}`;

  if (manual) {
    return {
      plan: "run",
      dateStr,
      slot: currentSlot,
      editionId: currentEditionId,
      message: `${at}: avvio manuale, genero l'edizione ${currentEditionId}.`,
    };
  }

  // Finestra mattina: 07:15 (435) – 18:59 (1139)
  if (mins >= 7 * 60 + 15 && mins < 19 * 60) {
    if (editionExists(dataDir, dateStr, "mattina")) {
      return {
        plan: "skip",
        dateStr,
        slot: "mattina",
        editionId: `${dateStr}-mattina`,
        message: `${at}: edizione del mattino (${dateStr}) già pubblicata.`,
      };
    }
    return {
      plan: "run",
      dateStr,
      slot: "mattina",
      editionId: `${dateStr}-mattina`,
      message: `${at}: finestra del mattino (07:30), pubblico l'edizione.`,
    };
  }

  // Finestra sera: 19:15 (1155) – 23:59 (1439)
  if (mins >= 19 * 60 + 15) {
    if (editionExists(dataDir, dateStr, "sera")) {
      return {
        plan: "skip",
        dateStr,
        slot: "sera",
        editionId: `${dateStr}-sera`,
        message: `${at}: edizione della sera (${dateStr}) già pubblicata.`,
      };
    }
    return {
      plan: "run",
      dateStr,
      slot: "sera",
      editionId: `${dateStr}-sera`,
      message: `${at}: finestra della sera (19:30), pubblico l'edizione.`,
    };
  }

  return {
    plan: "skip",
    dateStr,
    slot: currentSlot,
    editionId: currentEditionId,
    message: `${at}: fuori dalle finestre di pubblicazione (07:15 e 19:15 Roma).`,
  };
}

function main() {
  const frozen = process.env.GIORNALE_NOW ? Date.parse(process.env.GIORNALE_NOW) : null;
  if (frozen !== null && Number.isNaN(frozen)) {
    throw new Error(`GIORNALE_NOW non valido: ${process.env.GIORNALE_NOW}`);
  }
  const now = frozen ?? Date.now();
  const decision = decide(now);

  const outputs = {
    plan: decision.plan,
    date: decision.dateStr,
    slot: decision.slot,
    edition_id: decision.editionId,
    message: decision.message,
  };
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
