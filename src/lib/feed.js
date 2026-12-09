import { XMLParser } from "fast-xml-parser";
import { cleanText, decodeEntities, shortHash, normalizeUrl, truncate } from "./text.js";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  cdataPropName: "__cdata",
  trimValues: true,
  parseTagValue: false,
  // I feed reali contengono molte entità: le decodifichiamo noi in cleanText
  // per evitare il limite di espansione del parser.
  processEntities: false,
  htmlEntities: false,
});

const asArray = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);

function textOf(v) {
  if (v == null) return "";
  if (typeof v === "string" || typeof v === "number") return String(v);
  if (Array.isArray(v)) return v.map(textOf).join(" ");
  if (typeof v === "object") {
    if (v.__cdata != null) return String(v.__cdata);
    if (v["#text"] != null) return String(v["#text"]);
    return "";
  }
  return "";
}

function parseDate(v) {
  const s = textOf(v).trim();
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function atomLink(entry) {
  const links = asArray(entry.link);
  if (!links.length) return "";
  const alt =
    links.find((l) => !l["@_rel"] || l["@_rel"] === "alternate") || links[0];
  if (typeof alt === "string") return alt;
  return alt["@_href"] || textOf(alt) || "";
}

/** Estrae gli item grezzi da RSS 2.0, RDF o Atom. */
export function parseXmlItems(xml) {
  const doc = parser.parse(xml);

  // --- RSS 2.0 ---
  const channel = doc?.rss?.channel;
  if (channel) {
    return asArray(channel.item).map((it) => ({
      title: textOf(it.title),
      link:
        textOf(it.link) ||
        textOf(it.guid) ||
        textOf(it["@_rdf:about"]) ||
        "",
      date: parseDate(it.pubDate ?? it["dc:date"] ?? it.date),
      body:
        textOf(it.description) ||
        textOf(it["content:encoded"]) ||
        textOf(it.summary) ||
        "",
    }));
  }

  // --- RDF / RSS 1.0 ---
  const rdf = doc?.["rdf:RDF"];
  if (rdf) {
    return asArray(rdf.item).map((it) => ({
      title: textOf(it.title),
      link: textOf(it.link) || textOf(it["@_rdf:about"]) || "",
      date: parseDate(it["dc:date"] ?? it.date),
      body: textOf(it.description) || textOf(it["content:encoded"]) || "",
    }));
  }

  // --- Atom ---
  if (doc?.feed) {
    return asArray(doc.feed.entry).map((e) => ({
      title: textOf(e.title),
      link: atomLink(e),
      date: parseDate(e.published ?? e.updated),
      body: textOf(e.summary) || textOf(e.content) || "",
    }));
  }

  return [];
}

/** Da un feed XML a item normalizzati. */
export function rssItems(xml, source) {
  return parseXmlItems(xml)
    .map((raw) => normalizeItem(raw, source))
    .filter(Boolean);
}

/** Bing News incapsula l'URL originale nel parametro url= (o u=a1...). */
export function bingRealUrl(link) {
  const clean = String(link || "").replace(/&amp;/g, "&");
  try {
    const u = new URL(clean);
    const direct = u.searchParams.get("url");
    if (direct && /^https?:\/\//i.test(direct)) return direct;
    const encoded = u.searchParams.get("u");
    if (encoded && encoded.startsWith("a1")) {
      const b64 = encoded.slice(2).replace(/-/g, "+").replace(/_/g, "/");
      const decoded = Buffer.from(b64, "base64").toString("utf8");
      if (/^https?:\/\//i.test(decoded)) return decoded;
    }
  } catch {
    /* ignore */
  }
  return clean;
}

export function bingItems(xml, source) {
  const doc = parser.parse(xml);
  const channel = doc?.rss?.channel;
  if (!channel) return [];
  return asArray(channel.item)
    .map((it) => {
      const keys = Object.keys(it || {});
      const sourceKey = keys.find((k) => /source$/i.test(k));
      const rawSource = sourceKey ? textOf(it[sourceKey]) : "";
      const cleanSource = (rawSource || source)
        .replace(/\s+on\s+MSN$/i, "")
        .replace(/\s*-\s*MSN$/i, "")
        .trim();
      const item = normalizeItem(
        {
          title: textOf(it.title),
          link: bingRealUrl(textOf(it.link)),
          date: parseDate(it.pubDate),
          body: textOf(it.description),
        },
        cleanSource
      );
      return item;
    })
    .filter(Boolean);
}

export function normalizeItem(raw, source) {
  const title = cleanText(raw.title);
  const url = decodeEntities(String(raw.link || "")).trim();
  if (!title || title.length < 8 || !/^https?:\/\//i.test(url)) return null;
  return {
    id: shortHash(normalizeUrl(url) || title),
    title,
    url,
    source: (source || "fonte").trim(),
    publishedAt: raw.date || null,
    snippet: truncate(raw.body, 320),
  };
}
