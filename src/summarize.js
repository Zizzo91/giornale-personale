import { completeJSON, isLLMEnabled, providerInfo } from "./lib/llm.js";
import { truncate, norm } from "./lib/text.js";

const SPECIAL = new Set(["calcio", "f1"]);

const ITEM = {
  type: "OBJECT",
  properties: {
    id: { type: "STRING" },
    summary: { type: "STRING" },
    why: { type: "STRING" },
  },
  required: ["id", "summary", "why"],
};

const TV = {
  type: "OBJECT",
  properties: {
    evento: { type: "STRING" },
    ora: { type: "STRING" },
    canale: { type: "STRING" },
    certezza: { type: "STRING" },
  },
  required: ["evento", "ora", "canale", "certezza"],
};

function itemLine(it) {
  const snip = truncate(it.snippet, 200);
  return `[${it.id}] ${it.title}${snip ? ` — ${snip}` : " (solo titolo)"}`;
}

function sectionBlock(sec) {
  const max = sec.show ? ` (max ${sec.show})` : "";
  return `### ${sec.label}${max}\n${sec.items.map(itemLine).join("\n")}`;
}

function buildNewsPrompt({ sections, interests, dateLong }) {
  return `Sei l'editor di un giornale personale quotidiano. Oggi è ${dateLong}. Scrivi in italiano.

PROFILO DEL LETTORE:
"""
${interests}
"""

REGOLE:
1. Usa SOLO gli articoli elencati sotto. Non inventare fatti, nomi, numeri, date o link.
2. Scegli solo ciò che è davvero rilevante per il lettore. Scarta duplicati, pubblicità, notizie fuori tema, cronaca nera e gossip.
3. Per ogni articolo scelto restituisci l'id ESATTO, un summary (max 220 caratteri: il fatto in sé) e un why (max 120 caratteri: perché conta per lui, e cosa può fare se c'è un'azione).
4. tl_dr: esattamente 5 punti, max 130 caratteri, i più importanti della giornata, in ordine di priorità. Ogni punto deve riferirsi a una notizia che hai scelto nelle sezioni.
5. Per ogni sezione scegli i 2-3 articoli più utili, entro il massimo indicato nel titolo della sezione. Lascia una sezione vuota solo se nessun articolo è davvero pertinente: il lettore vuole copertura di tutte le sue aree.
6. Non scrivere "secondo l'articolo" o "il titolo dice": scrivi direttamente il fatto.
7. Se un titolo è in inglese, riassumilo in italiano.
8. Se di un articolo hai solo il titolo e nessun estratto, riassumi solo ciò che il titolo dice: non aggiungere dettagli, numeri o conseguenze che non conosci.

ARTICOLI DISPONIBILI:
${sections.map(sectionBlock).join("\n\n")}

FORMATO DI RISPOSTA (JSON, niente altro testo):
{"tl_dr":["punto 1","punto 2","punto 3","punto 4","punto 5"],
 "sections":{${sections.map((s) => `"${s.id}":[{"id":"ID_ARTICOLO","summary":"...","why":"..."}]`).join(", ")}}}
Usa solo gli id di sezione qui elencati. Se una sezione non ha nulla di valido, lasciala come array vuoto.`;
}

function buildSportPrompt({ football, sessions, moto, articles, dateLong }) {
  const fx = football.length
    ? football.map((f) => `- ${f.event} | ${f.league}${f.venue ? ` | ${f.venue}` : ""}`).join("\n")
    : "(nessuna partita rilevata da fonte strutturata: ricavale dagli articoli)";
  const f1 = sessions.length
    ? sessions.map((s) => `- ${s.session} | ${s.circuit}`).join("\n")
    : "(nessuna sessione F1 rilevata)";
  return `Sei un editor sportivo. Oggi è ${dateLong}. Scrivi in italiano.

PARTITE DI CALCIO DA CONSIDERARE:
${fx}

SESSIONI F1:
${f1}

SESSIONI MOTOGP:
${moto.length ? moto.map((m) => `- ${m.session} | ${m.circuit}`).join("\n") : "(nessuna sessione rilevata)"}

ARTICOLI (contengono spesso orari e canali TV):
${articles.map(itemLine).join("\n") || "(nessuno)"}

COMPITO:
- football_tv: per ogni partita, restituisci evento (es. "Monza – Brescia"), ora (HH:MM, ora italiana) e canale italiano (es. "Sky Sport 1", "DAZN", "TV8"). Se il canale non è indicato negli articoli lascia canale "" e certezza "bassa". Non inventare canali.
- f1_tv e motogp_tv: stessa cosa per le sessioni (es. "Prove libere 1", "Qualifiche", "Gara").
- calcio: fino a 2 notizie rilevanti (Monza, Reggina, italiane in Europa) con id esatto, summary (max 200) e why (max 110).
- f1: fino a 2 notizie (F1 o MotoGP) con id esatto, summary (max 200) e why (max 110).
Scarta calciomercato e retroscena: tieni solo notizie utili (partite, risultati, infortuni, ufficialità).

FORMATO DI RISPOSTA (JSON, niente altro testo):
{"football_tv":[{"evento":"Monza – Brescia","ora":"15:00","canale":"DAZN","certezza":"alta"}],
 "f1_tv":[{"evento":"Qualifiche","ora":"16:00","canale":"Sky Sport F1","certezza":"alta"}],
 "motogp_tv":[{"evento":"Gara","ora":"14:00","canale":"Sky Sport MotoGP","certezza":"media"}],
 "calcio":[{"id":"ID_ARTICOLO","summary":"...","why":"..."}],
 "f1":[{"id":"ID_ARTICOLO","summary":"...","why":"..."}]}
Se non hai elementi per una lista, usa un array vuoto.`;
}

function buildMarketPrompt({ markets, articles, dateLong }) {
  const crypto = markets.crypto
    .map((c) => `${c.label}: ${c.price == null ? "n/d" : `€${c.price.toLocaleString("it-IT")}`} (${c.change == null ? "n/d" : `${c.change >= 0 ? "+" : ""}${c.change.toFixed(2)}%`} 24h)`)
    .join("\n");
  const etfs = markets.etfs
    .map((e) => `${e.label}: ${e.price == null ? "n/d" : `€${e.price.toLocaleString("it-IT")}`} (${e.change == null ? "n/d" : `${e.change >= 0 ? "+" : ""}${e.change.toFixed(2)}%`})`)
    .join("\n");
  return `Sei un analista di mercati. Oggi è ${dateLong}. Scrivi in italiano, tono asciutto.

DATI DI OGGI:
CRYPTO
${crypto || "(nessun dato)"}

ETF
${etfs || "(nessun dato)"}

ARTICOLI UTILI:
${articles.map(itemLine).join("\n") || "(nessuno)"}

COMPITO: scrivi due frasi brevi (max 200 caratteri ciascuna) che spieghino COSA HA MOSSO i mercati:
- crypto: cosa ha mosso Bitcoin (ETF, tassi, regolazione, liquidazioni, notizie macro)
- etf: cosa ha mosso i principali mercati azionari
Usa solo cause citate negli articoli. Se non trovi una causa, scrivi esattamente: "Nessuna causa evidente nelle notizie di oggi." Non inventare numeri.

FORMATO DI RISPOSTA (JSON, niente altro testo):
{"crypto":"una frase","etf":"una frase"}`;
}

function schemaNews(ids) {
  return {
    type: "OBJECT",
    properties: {
      tl_dr: { type: "ARRAY", items: { type: "STRING" } },
      sections: {
        type: "OBJECT",
        properties: Object.fromEntries(ids.map((id) => [id, { type: "ARRAY", items: ITEM }])),
        required: ids,
      },
    },
    required: ["tl_dr", "sections"],
  };
}

const schemaSport = {
  type: "OBJECT",
  properties: {
    football_tv: { type: "ARRAY", items: TV },
    f1_tv: { type: "ARRAY", items: TV },
    motogp_tv: { type: "ARRAY", items: TV },
    calcio: { type: "ARRAY", items: ITEM },
    f1: { type: "ARRAY", items: ITEM },
  },
  required: ["football_tv", "f1_tv", "motogp_tv", "calcio", "f1"],
};

const schemaMarket = {
  type: "OBJECT",
  properties: {
    crypto: { type: "STRING" },
    etf: { type: "STRING" },
  },
  required: ["crypto", "etf"],
};

export function fallbackSection(sec) {
  const max = sec.show ?? 2;
  return {
    id: sec.id,
    label: sec.label,
    icon: sec.icon,
    items: sec.items.slice(0, max).map((it) => ({
      title: it.title,
      url: it.url,
      source: it.source,
      time: it.publishedAt,
      summary: truncate(it.snippet, 220),
      why: "",
    })),
  };
}

export function fallbackTldr(sections, n = 5) {
  const out = [];
  for (const sec of sections) {
    for (const it of sec.items) {
      if (out.length >= n) return out;
      out.push(truncate(it.title, 120));
    }
  }
  return out;
}

function fallbackTv(config, sports) {
  return {
    football: (sports.football || []).map((f) => ({
      time: f.time,
      event: f.event,
      league: f.league,
      channel: f.channel || "",
      certainty: "",
    })),
    f1: (sports.f1 || []).map((s) => ({
      time: s.time,
      event: s.session,
      league: s.circuit,
      channel: config.sports?.f1?.defaultChannel || "",
      certainty: "media",
    })),
    motogp: [],
  };
}

function pickItems(sec, list, used) {
  const byId = new Map(sec.items.map((i) => [i.id, i]));
  const max = sec.show ?? 2;
  const out = [];
  for (const li of list || []) {
    const src = byId.get(String(li?.id || ""));
    if (!src) continue;
    if (used.has(src.url)) continue;
    used.add(src.url);
    out.push({
      title: src.title,
      url: src.url,
      source: src.source,
      time: src.publishedAt,
      summary: truncate(li.summary || src.snippet, 260) || truncate(src.snippet, 260),
      why: truncate(li.why || "", 160),
    });
    if (out.length >= max) break;
  }
  return out;
}

function mergeFootball(fixtures, tvList) {
  if (!fixtures.length) {
    return (tvList || [])
      .filter((t) => t?.evento)
      .map((t) => ({
        time: t.ora || "",
        event: t.evento,
        league: "",
        channel: t.canale || "",
        certainty: t.certezza || "",
      }));
  }
  return fixtures.map((f) => {
    const home = norm(f.home || "");
    const away = norm(f.away || "");
    const hit = (tvList || []).find((t) => {
      const s = norm(t?.evento || "");
      return home && away && s.includes(home) && s.includes(away);
    });
    return {
      time: f.time,
      event: f.event,
      league: f.league,
      channel: hit?.canale || "",
      certainty: hit?.certezza || "",
    };
  });
}

function mergeF1(sessions, tvList, defaultChannel) {
  if (!sessions.length) {
    return (tvList || [])
      .filter((t) => t?.evento)
      .map((t) => ({
        time: t.ora || "",
        event: t.evento,
        league: "",
        channel: t.canale || "",
        certainty: t.certezza || "",
      }));
  }
  return sessions.map((s) => {
    const label = norm(s.session);
    const hit = (tvList || []).find((t) => norm(t?.evento || "").includes(label));
    return {
      time: s.time,
      event: s.session,
      league: s.circuit,
      channel: hit?.canale || defaultChannel || "",
      certainty: hit?.certezza || (defaultChannel ? "media" : ""),
    };
  });
}

/**
 * Costruisce i contenuti editoriali. Se l'IA non c'è o fallisce,
 * restituisce un'edizione completa basata sui titoli (mai vuota).
 */
export async function buildHighlights({ config, interests, news, sports, markets, dateLong, log = () => {}, useLLM = true }) {
  const result = {
    tl_dr: fallbackTldr(news.sections),
    sections: news.sections.map(fallbackSection),
    tv: fallbackTv(config, sports),
    drivers: { crypto: "", etf: "" },
    llm: null,
    warnings: [],
  };

  if (!useLLM || !isLLMEnabled()) {
    result.warnings.push(
      useLLM
        ? "IA non configurata: edizione generata dai soli titoli."
        : "Modalità senza IA richiesta: titoli ed estratti originali."
    );
    return result;
  }

  const info = providerInfo();
  const meta = { provider: info.name, model: info.model, calls: 0, errors: [] };
  // Groq free ha 8k token al minuto: prompt più corto e risposte più brevi.
  const compact = info.name === "groq";

  const withItems = (list, max) =>
    list.map((s) => (compact ? { ...s, items: s.items.slice(0, max) } : s));

  const newsSections = withItems(
    news.sections.filter((s) => !SPECIAL.has(s.id) && s.items.length),
    compact ? 5 : 99
  );
  const calcioSec = news.sections.find((s) => s.id === "calcio");
  const f1Sec = news.sections.find((s) => s.id === "f1");
  const mercatiSec = news.sections.find((s) => s.id === "mercati");

  const used = new Set();
  const llmBySection = new Map();
  let newsOk = false;
  let sportOk = false;

  // ---- 1. Notizie ----
  if (newsSections.length) {
    try {
      const prompt = buildNewsPrompt({ sections: newsSections, interests, dateLong });
      const { data } = await completeJSON({
        prompt,
        schema: schemaNews(newsSections.map((s) => s.id)),
        temperature: 0.2,
        maxTokens: compact ? 3072 : 4096,
        label: "notizie",
      });
      meta.calls++;
      newsOk = true;
      for (const sec of newsSections) {
        llmBySection.set(sec.id, pickItems(sec, data?.sections?.[sec.id], used));
      }
      const tldr = (data?.tl_dr || []).filter((s) => typeof s === "string" && s.trim()).slice(0, 5);
      if (tldr.length) result.tl_dr = tldr.map((s) => truncate(s, 140));
    } catch (err) {
      meta.errors.push(`notizie: ${String(err?.message || err)}`);
      log(`  ✗ IA notizie: ${String(err?.message || err)}`);
    }
  }

  // ---- 2. Sport ----
  const sportArticles = [
    ...(compact ? (calcioSec?.items || []).slice(0, 5) : calcioSec?.items || []),
    ...(compact ? (f1Sec?.items || []).slice(0, 5) : f1Sec?.items || []),
  ];
  const hasSport =
    sportArticles.length || (sports.football || []).length || (sports.f1 || []).length;
  if (hasSport) {
    try {
      const prompt = buildSportPrompt({
        football: sports.football || [],
        sessions: sports.f1 || [],
        moto: sports.motogp || [],
        articles: sportArticles,
        dateLong,
      });
      const { data } = await completeJSON({ prompt, schema: schemaSport, temperature: 0.2, maxTokens: 2048, label: "sport" });
      meta.calls++;
      sportOk = true;
      if (calcioSec) llmBySection.set("calcio", pickItems(calcioSec, data?.calcio, used));
      if (f1Sec) llmBySection.set("f1", pickItems(f1Sec, data?.f1, used));
      result.tv.football = mergeFootball(sports.football || [], data?.football_tv);
      result.tv.f1 = mergeF1(sports.f1 || [], data?.f1_tv, config.sports?.f1?.defaultChannel);
      if ((data?.motogp_tv || []).length) {
        result.tv.motogp = data.motogp_tv
          .filter((t) => t?.evento)
          .map((t) => ({ time: t.ora || "", event: t.evento, league: "", channel: t.canale || "", certainty: t.certezza || "" }));
      }
    } catch (err) {
      meta.errors.push(`sport: ${String(err?.message || err)}`);
      log(`  ✗ IA sport: ${String(err?.message || err)}`);
    }
  }

  // ---- 3. Mercati ----
  if (mercatiSec?.items.length && (markets.crypto.length || markets.etfs.length)) {
    try {
      const prompt = buildMarketPrompt({ markets, articles: mercatiSec.items, dateLong });
      const { data } = await completeJSON({ prompt, schema: schemaMarket, temperature: 0.2, maxTokens: 800, label: "mercati" });
      meta.calls++;
      result.drivers.crypto = truncate(data?.crypto || "", 240);
      result.drivers.etf = truncate(data?.etf || "", 240);
    } catch (err) {
      meta.errors.push(`mercati: ${String(err?.message || err)}`);
      log(`  ✗ IA mercati: ${String(err?.message || err)}`);
    }
  }

  // ---- Composizione finale ----
  result.sections = news.sections.map((sec) => {
    const fallback = fallbackSection(sec);
    const ok = SPECIAL.has(sec.id) ? sportOk : newsOk;
    if (!ok) return fallback;
    const picked = (llmBySection.get(sec.id) || []).slice(0, sec.show ?? 2);
    // Copertura minima: se l'IA non ha scelto nulla ma ci sono articoli,
    // mostro il più recente invece di lasciare l'area vuota.
    const items = picked.length
      ? picked
      : sec.items.length
        ? fallbackSection({ ...sec, show: 1 }).items
        : [];
    return { ...fallback, items };
  });

  // Completa i 5 punti se l'IA ne ha restituiti meno.
  if (result.tl_dr.length < 5) {
    const have = new Set(result.tl_dr.map((s) => norm(s).slice(0, 40)));
    outer: for (const sec of result.sections) {
      for (const it of sec.items) {
        if (result.tl_dr.length >= 5) break outer;
        const key = norm(it.title).slice(0, 40);
        if (have.has(key)) continue;
        have.add(key);
        result.tl_dr.push(truncate(it.title, 130));
      }
    }
  }

  if (!newsOk) result.warnings.push("Riassunti non disponibili: titoli ed estratti originali.");
  if (!sportOk) result.warnings.push("TV/orari non verificati dall'IA.");

  result.llm = meta;
  return result;
}
