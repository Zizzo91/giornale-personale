import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { ROOT, readEditions, writePublic } from "./publish.js";

/** Rigenera solo l'HTML dalle edizioni già salvate: niente IA, niente Telegram. */
function resolveSiteUrl(config) {
  const raw = process.env.SITE_URL || config.settings?.siteUrl || "";
  if (raw) return raw.endsWith("/") ? raw : `${raw}/`;
  const repo = process.env.GITHUB_REPOSITORY || "";
  if (!repo.includes("/")) return "";
  const [owner, name] = repo.split("/");
  if (name.toLowerCase() === `${owner.toLowerCase()}.github.io`) return `https://${owner}.github.io/`;
  return `https://${owner}.github.io/${name}/`;
}

const config = YAML.parse(fs.readFileSync(path.join(ROOT, "config", "config.yml"), "utf8"));
const editions = readEditions();
writePublic(editions, resolveSiteUrl(config), config.utilityLinks || []);
console.log(`HTML rigenerato da ${editions.length} edizioni (senza IA e senza notifiche).`);
