import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  renderEdition,
  renderArchive,
  MANIFEST,
  SERVICE_WORKER,
  ROBOTS,
  ICON_SVG,
} from "./render.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, "..");
export const DATA_DIR = path.join(ROOT, "data");
export const PUBLIC_DIR = path.join(ROOT, "public");

function sortKey(ed) {
  const date = String(ed.date || "");
  const rank = ed.slot === "sera" ? "2" : "1";
  return `${date}-${rank}`;
}

export function readEditions() {
  if (!fs.existsSync(DATA_DIR)) return [];
  return fs
    .readdirSync(DATA_DIR)
    .filter((f) => /^\d{4}-\d{2}-\d{2}(?:-(?:mattina|sera))?\.json$/.test(f))
    .map((f) => {
      try {
        const parsed = JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), "utf8"));
        const id = parsed.editionId || f.replace(/\.json$/, "");
        const slot = parsed.slot || (id.endsWith("-sera") ? "sera" : "mattina");
        const slotLabel =
          parsed.slotLabel || (slot === "sera" ? "Edizione della Sera" : "Edizione del Mattino");
        return { ...parsed, editionId: id, slot, slotLabel };
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .sort((a, b) => sortKey(b).localeCompare(sortKey(a)));
}

/** Rigenera tutte le pagine HTML dallo storico in data/. Non tocca i JSON. */
export function writePublic(editions, siteUrl, utilityLinks = []) {
  fs.rmSync(PUBLIC_DIR, { recursive: true, force: true });
  fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  const withLinks = (ed) => (ed.utilityLinks?.length ? ed : { ...ed, utilityLinks });

  editions.forEach((ed, i) => {
    const editionNumber = editions.length - i;
    const slug = ed.editionId || ed.date;
    fs.writeFileSync(
      path.join(PUBLIC_DIR, `${slug}.html`),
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
