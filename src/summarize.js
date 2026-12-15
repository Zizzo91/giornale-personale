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

function buildNewsPrompt({ sections, interests, dateLong, dateISO }) {
  return `Sei l'editor di un giornale personale quotidiano. Oggi è ${dateLong} (${dateISO}). Scrivi in italiano, stile quotidiano: concreto, asciutto, senza enfasi.

PROFILO DEL LETTORE:
"""
${interests}
"""

REGOLE:
1. Usa SOLO gli articoli elencati sotto. Non inventare fatti, nomi, numeri, date o link.
2. Scegli solo ciò che è davvero rilevante per il lettore. Scarta duplicati, pubblicità, notizie fuori tema, cronaca nera e gossip.
3. Per ogni articolo scelto restituisci l'id ESATTO, un summary (max 220 caratteri: il fatto in sé) e un why (max 120 caratteri: perché conta per lui, e cosa può fare se c'è un'azione).
4. lead: l'id dell'articolo più importante della giornata per questo lettore (uno solo, deve essere tra quelli che hai scelto).
5. tl_dr: esattamente 5 punti, max 130 caratteri, i più importanti della giornata, in ordine di priorità. Ogni punto deve riferirsi a una notizia che hai scelto nelle sezioni.
6. Copertura: scegli ALMENO 2 articoli per ogni sezione che ne ha almeno 2 pertinenti, fino al massimo indicato nel titolo della sezione. Il lettore vuole un giornale completo, non un assaggio: una sezione vuota va bene solo se nessun articolo è pertinente.
7. Per "Cinema e serie TV" preferisci uscite in sala, arrivi in streaming, nuove stagioni, classifiche e notizie di produzione; evita recensioni generiche e pettegolezzi.
8. Non scrivere "secondo l'articolo" o "il titolo dice": scrivi direttamente il fatto.
9. Se un titolo è in inglese, riassumilo in italiano.
10. Se di un articolo hai solo il titolo e nessun estratto, riassumi solo ciò che il titolo dice: non aggiungere dettagli, numeri o conseguenze che non conosci.
11. Scarta gli eventi già avvenuti: se dal titolo o dall'estratto risulta una data di evento precedente a oggi (${dateISO}), non sceglierlo. Non presentare mai come imminente un evento che è già passato; se la data non compare, non affermare che è "oggi" o "domani".

ARTICOLI DISPONIBILI:
${sections.map(sectionBlock).join("\n\n")}

FORMATO DI RISPOSTA (JSON, niente altro testo):
{"lead":"ID_ARTICOLO","tl_dr":["punto 1","punto 2","punto 3","punto 4","punto 5"],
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

PARTITE DI CALCIO DA CONSIDERARE (orari ufficiali, copia il testo esatto dopo il trattino):
${fx}

SESSIONI F1:
${f1}

SESSIONI MOTOGP:
${moto.length ? moto.map((m) => `- ${m.session} | ${m.circuit}`).join("\n") : "(nessuna sessione rilevata)"}

ARTICOLI (contengono spesso orari e canali TV):
${articles.map(itemLine).join("\n") || "(nessuno)"}

COMPITO:
- football_tv: una riga per OGNI partita elencata sopra. In "evento" copia ESATTAMENTE il testo della partita (es. se sopra c'è "Hapoel Beer Sheva – Juventus", scrivi "Hapoel Beer Sheva – Juventus", non invertire e non abbreviare). In "ora" metti HH:MM ora italiana. In "canale" il canale italiano se compare negli articoli (es. "Sky Sport 1", "DAZN", "TV8", "Amazon Prime Video"); se non compare lascia "" e certezza "bassa". Non inventare canali.
- f1_tv e motogp_tv: stessa cosa per le sessioni (es. "Prove libere 1", "Qualifiche", "Gara"), copiando il nome della sessione.
- calcio: fino a 3 notizie rilevanti (Monza, Reggina, italiane in Europa) con id esatto, summary (max 200) e why (max 110).
- f1: fino a 3 notizie (F1 o MotoGP) con id esatto, summary (max 200) e why (max 110).
Scarta calciomercato e retroscena: tieni solo notizie utili (partite, risultati, infortuni, ufficialità).

FORMATO DI RISPOSTA (JSON, niente altro testo):
{"football_tv":[{"evento":"Hapoel Beer Sheva – Juventus","ora":"18:45","canale":"Sky Sport","certezza":"alta"}],
 "f1_tv":[{"evento":"Qualifiche","ora":"16:00","canale":"Sky Sport F1","certezza":"alta"}],
 "motogp_tv":[{"evento":"Gara","ora":"14:00","canale":"Sky Sport MotoGP","certezza":"media"}],
 "calcio":[{"id":"ID_ARTICOLO","summary":"...","why":"..."}],
 "f1":[{"id":"ID_ARTICOLO","summary":"...","why":"..."}]}
Se non hai elementi per una lista, usa un array vuoto.`;
}

function buildMarketPrompt({ markets, articles, dateLong }) {
  const rows = [
    ...markets.crypto.map((c) => ({ sym: c.code || c.label || "BTC", label: c.label, price: c.price, change: c.change, suffix: "24h" })),
    ...markets.etfs.map((e) => ({ sym: e.code || e.symbol || e.label, label: e.label, price: e.price, change: e.change, suffix: "seduta" })),
  ];
  const data = rows
    .map(
      (r) =>
        `${r.sym} (${r.label}): ${r.price == null ? "n/d" : `€${r.price.toLocaleString("it-IT")}`} — ${
          r.change == null ? "variazione n/d" : `${r.change >= 0 ? "+" : ""}${r.change.toFixed(2)}% (${r.suffix})`
        }`
    )
    .join("\n");
  return `Sei un analista di mercati. Oggi è ${dateLong}. Scrivi in italiano, tono asciutto e concreto.

DATI DI OGGI (segno e variazione sono reali):
${data || "(nessun dato)"}

ARTICOLI DI OGGI SU MERCATI E MACRO:
${articles.map(itemLine).join("\n") || "(nessuno)"}

COMPITO:
Per OGNI simbolo elencato sopra scrivi una spiegazione da giornale (max 200 caratteri) che risponda a "perché si muove così oggi".
- Parti dal dato: "giù dell'x%", "in rialzo", "seduta piatta" e aggiungi la causa.
- Usa come causa SOLO ciò che è scritto negli articoli (dati macro, decisioni banche centrali, trimestrali, flussi ETF, notizie sul settore).
- Se gli articoli non spiegano il movimento, scrivi cosa si può dire con certezza (es. "Nessuna causa nelle notizie di oggi: listino in attesa dei dati sull'inflazione") senza inventare cause o numeri.
- Non ripetere la stessa frase per tutti i simboli: se il driver è comune, dillo una volta e differenzia con il dato del singolo indice.
- Mai consigli di investimento.

FORMATO DI RISPOSTA (JSON, niente altro testo):
{"market_why":[{"simbolo":"BTC","testo":"..."},{"simbolo":"SWDA","testo":"..."}]}
Una voce per ogni simbolo: ${rows.map((r) => r.sym).join(", ") || "nessuno"}.`;
}

function schemaNews(ids) {
  return {
    type: "OBJECT",
    properties: {
      lead: { type: "STRING" },
      tl_dr: { type: "ARRAY", items: { type: "STRING" } },
      sections: {
        type: "OBJECT",
        properties: Object.fromEntries(ids.map((id) => [id, { type: "ARRAY", items: ITEM }])),
        required: ids,
      },
    },
    required: ["lead", "tl_dr", "sections"],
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

const MARKET_WHY = {
  type: "OBJECT",
  properties: {
    simbolo: { type: "STRING" },
    testo: { type: "STRING" },
  },
  required: ["simbolo", "testo"],
};

const schemaMarket = {
  type: "OBJECT",
  properties: {
    market_why: { type: "ARRAY", items: MARKET_WHY },
  },
  required: ["market_why"],
};

export function fallbackSection(sec) {
  const max = sec.show ?? 2;
  return {
    id: sec.id,
    label: sec.label,
    icon: sec.icon,
    items: sec.items.slice(0, max).map(fallbackItem),
    briefs: sec.items.slice(max, max + 3).map(briefItem),
  };
}

function briefItem(it) {
  return {
    title: it.title,
    url: it.url,
    source: it.source,
    time: it.publishedAt,
  };
}

function fallbackItem(it) {
  return {
    title: it.title,
    url: it.url,
    source: it.source,
    time: it.publishedAt,
    summary: truncate(it.snippet, 220),
    why: "",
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
  const guide = sports.guide || [];
  return {
    football: mergeFootball(sports.football || [], [], config, guide),
    f1: mergeF1(sports.f1 || [], [], config.sports?.f1?.defaultChannel, guide),
    motogp: mergeMotogp(guide),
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
      id: src.id,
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

const NAME_STOP = new Set([
  "ac", "fc", "ss", "as", "us", "cf", "sc", "afc", "cd", "ud", "sv", "club", "calcio",
  "the", "de", "di", "do", "da", "dos", "der", "von", "van", "team",
]);

function nameTokens(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter((w) => w.length >= 3 && !NAME_STOP.has(w));
}

function eventHasTeam(eventTokens, teamName) {
  const t = nameTokens(teamName);
  return t.length > 0 && t.some((w) => eventTokens.includes(w));
}

function competitionChannel(config, league) {
  const map = config?.sports?.football?.competitionChannels || {};
  const l = norm(league || "");
  if (!l) return "";
  for (const [key, value] of Object.entries(map)) {
    if (l.includes(norm(key))) return value;
  }
  return "";
}

function teamInEvent(eventTokens, teamName) {
  const t = nameTokens(teamName);
  return t.length > 0 && t.every((w) => eventTokens.includes(w));
}

function guideFootballEntry(fixture, guide) {
  const matches = (guide || []).filter((g) => fixtureGuideMatch(fixture, g));
  if (!matches.length) return null;
  return matches.sort((a, b) => guideScore(b) - guideScore(a))[0];
}

function fixtureGuideMatch(fixture, g) {
  if (g.sport && g.sport !== "calcio") return false;
  const et = nameTokens(`${fixture.event || ""} ${fixture.home || ""} ${fixture.away || ""}`);
  const gt = nameTokens(g.event || "");
  if (!gt.length) return false;
  if (teamInEvent(gt, fixture.home) && teamInEvent(gt, fixture.away)) return true;
  // Nomi abbreviati: tutte le parole dell'evento guidato sono nel testo ufficiale.
  return gt.length >= 2 && gt.every((w) => et.includes(w));
}

function guideScore(g) {
  return (g?.channel ? 2 : 0) + (g?.source === "CampioneIT" ? 1 : 0);
}

function guideToTv(g) {
  const source = g.source || "CampioneIT";
  return {
    time: g.time,
    event: g.event,
    league: g.league || "",
    channel: g.channel || "",
    certainty: g.certainty || (source === "CampioneIT" ? "alta" : "media"),
    channelSource: source,
  };
}

function tvMinutes(value) {
  const m = String(value || "").match(/(\d{1,2}):(\d{2})/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : 24 * 60;
}

function sortTv(list) {
  return [...list].sort((a, b) => tvMinutes(a.time) - tvMinutes(b.time));
}

/** Eventi di calcio del palinsesto che non sono già coperti dalle partite. */
function footballExtras(fixtures, guide) {
  return (guide || [])
    .filter((g) => (!g.sport || g.sport === "calcio") && g.channel)
    .filter((g) => !(fixtures || []).some((f) => fixtureGuideMatch(f, g)))
    .map(guideToTv);
}

function mergeFootball(fixtures, tvList, config, guide) {
  if (!fixtures.length) {
    // Senza fixture il blocco TV resta utile: è il palinsesto calcio del giorno.
    const fromGuide = sortTv(
      (guide || [])
        .filter((g) => (!g.sport || g.sport === "calcio") && g.channel)
        .map(guideToTv)
    ).slice(0, 12);
    if (fromGuide.length) return fromGuide;
    return (tvList || [])
      .filter((t) => t?.evento && t?.canale)
      .map((t) => ({
        time: t.ora || "",
        event: t.evento,
        league: "",
        channel: t.canale || "",
        certainty: t.certezza || "",
      }));
  }
  const fromFixtures = fixtures.map((f) => {
    const hit = (tvList || []).find((t) => {
      const tt = nameTokens(t?.evento || "");
      if (!tt.length) return false;
      // entrambe le squadre devono comparire nell'evento scritto dall'IA
      const both = eventHasTeam(tt, f.home) && eventHasTeam(tt, f.away);
      // oppure l'evento dell'IA è contenuto nel testo ufficiale (nomi abbreviati)
      return both || (tt.length >= 2 && tt.every((w) => etHasWord(f, w)));
    });
    const guided = guideFootballEntry(f, guide);
    const fallback = competitionChannel(config, f.league);
    const channel = guided?.channel || hit?.canale || fallback || "";
    return {
      time: f.time,
      event: f.event,
      league: f.league,
      channel,
      // Prima il palinsesto TV (CampioneIT/CronacaPop), poi le notizie,
      // infine i diritti TV della competizione.
      certainty: guided?.channel
        ? guided.certainty || "alta"
        : hit?.canale
          ? hit.certezza || "media"
          : channel
            ? "media"
            : "",
      channelSource: guided?.channel
        ? guided.source || "CampioneIT"
        : hit?.canale
          ? "notizie"
          : fallback
            ? "diritti TV"
            : "",
    };
  });
  return sortTv([...fromFixtures, ...footballExtras(fixtures, guide)])
    .filter((e) => e.channel)
    .slice(0, 12);
}

function etHasWord(fixture, word) {
  const et = nameTokens(`${fixture.event || ""} ${fixture.home || ""} ${fixture.away || ""}`);
  return et.includes(word);
}

function guideSessionEntry(session, guide) {
  const label = norm(session);
  const matches = (guide || []).filter((g) => {
    if (g.sport && g.sport !== "f1" && g.sport !== "motori") return false;
    const ev = norm(g.event || "");
    return ev === label || ev.includes(label) || label.includes(ev);
  });
  if (!matches.length) return null;
  return matches.sort((a, b) => guideScore(b) - guideScore(a))[0];
}

function mergeF1(sessions, tvList, defaultChannel, guide) {
  if (!sessions.length) {
    const fromGuide = sortTv(
      (guide || [])
        .filter((g) => {
          if (!g.channel) return false;
          if (g.sport === "f1" || g.sport === "motori") return true;
          const t = norm(`${g.event} ${g.league}`);
          return /formula 1|\bf1\b/.test(t);
        })
        .map(guideToTv)
    );
    if (fromGuide.length) return fromGuide;
    return (tvList || [])
      .filter((t) => t?.evento && t?.canale)
      .map((t) => ({
        time: t.ora || "",
        event: t.evento,
        league: "",
        channel: t.canale || "",
        certainty: t.certezza || "",
      }));
  }
  return sessions.map((s) => {
    const hit = (tvList || []).find((t) => norm(t?.evento || "").includes(norm(s.session)));
    const guided = guideSessionEntry(s.session, guide);
    const channel = guided?.channel || hit?.canale || defaultChannel || "";
    return {
      time: s.time,
      event: s.session,
      league: s.circuit,
      channel,
      certainty: guided?.channel
        ? guided.certainty || "alta"
        : hit?.canale
          ? hit.certezza || "media"
          : channel
            ? "media"
            : "",
      channelSource: guided?.channel
        ? guided.source || "CampioneIT"
        : hit?.canale
          ? "notizie"
          : defaultChannel
            ? "diritti TV"
            : "",
    };
  });
}

function mergeMotogp(guide) {
  return sortTv(
    (guide || [])
      .filter((g) => {
        if (!g.channel) return false;
        if (g.sport === "motogp") return true;
        return /motogp|moto gp|moto2|moto3/.test(norm(`${g.event} ${g.league}`));
      })
      .map(guideToTv)
  );
}

/**
 * Costruisce i contenuti editoriali. Se l'IA non c'è o fallisce,
 * restituisce un'edizione completa basata sui titoli (mai vuota).
 */
export async function buildHighlights({ config, interests, news, sports, markets, date, dateLong, log = () => {}, useLLM = true }) {
  const result = {
    lead: null,
    tl_dr: fallbackTldr(news.sections),
    sections: news.sections.map(fallbackSection),
    tv: fallbackTv(config, sports),
    drivers: { crypto: "", etf: "", perSymbol: {} },
    llm: null,
    warnings: [],
  };

  if (!useLLM || !isLLMEnabled()) {
    const first = result.sections.find((s) => s.items?.length);
    if (first) result.lead = { ...first.items[0], section: first.label, sectionId: first.id };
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
      const prompt = buildNewsPrompt({ sections: newsSections, interests, dateLong, dateISO: date });
      const { data } = await completeJSON({
        prompt,
        schema: schemaNews(newsSections.map((s) => s.id)),
        temperature: 0.2,
        maxTokens: compact ? 3072 : 4096,
        label: "notizie",
      });
      meta.calls++;
      newsOk = true;
      const pickedById = new Map();
      for (const sec of newsSections) {
        const items = pickItems(sec, data?.sections?.[sec.id], used);
        llmBySection.set(sec.id, items);
        for (const it of items) pickedById.set(it.id, { item: it, sec });
      }
      const lead = pickedById.get(String(data?.lead || ""));
      if (lead) result.lead = { ...lead.item, section: lead.sec.label, sectionId: lead.sec.id };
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
      result.tv.football = mergeFootball(sports.football || [], data?.football_tv, config, sports.guide);
      result.tv.f1 = mergeF1(
        sports.f1 || [],
        data?.f1_tv,
        config.sports?.f1?.defaultChannel,
        sports.guide
      );
      const motogpGuide = mergeMotogp(sports.guide);
      if (motogpGuide.length) {
        result.tv.motogp = motogpGuide;
      } else if ((data?.motogp_tv || []).length) {
        result.tv.motogp = data.motogp_tv
          .filter((t) => t?.evento && t?.canale)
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
      const { data } = await completeJSON({ prompt, schema: schemaMarket, temperature: 0.2, maxTokens: 900, label: "mercati" });
      meta.calls++;
      for (const w of data?.market_why || []) {
        const sym = String(w?.simbolo || "").trim().toUpperCase();
        const text = truncate(String(w?.testo || ""), 230);
        if (sym && text) result.drivers.perSymbol[sym] = text;
      }
      result.drivers.crypto = result.drivers.perSymbol.BTC || "";
      result.drivers.etf =
        result.drivers.perSymbol.SWDA || result.drivers.perSymbol.CSPX || result.drivers.perSymbol.CNDX || "";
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
    let items = picked;
    if (!items.length) {
      items = sec.items.length ? fallbackSection({ ...sec, show: 1 }).items : [];
    } else {
      // L'IA a volte è troppo selettiva: garantisco almeno 2 voci per sezione
      // quando ci sono abbastanza articoli pertinenti.
      const target = Math.min(2, sec.show ?? 2, sec.items.length);
      const have = new Set(items.map((it) => it.url));
      for (const it of sec.items) {
        if (items.length >= target) break;
        if (have.has(it.url)) continue;
        have.add(it.url);
        items = [...items, fallbackItem(it)];
      }
    }
    const usedUrls = new Set(items.map((it) => it.url));
    const briefs = sec.items
      .filter((it) => !usedUrls.has(it.url))
      .slice(0, 3)
      .map(briefItem);
    return { ...fallback, items, briefs };
  });

  // Lead garantito: se l'IA non l'ha indicato (o ha dato un id errato),
  // apro con la prima notizia disponibile.
  if (!result.lead) {
    for (const sec of result.sections) {
      const it = sec.items.find((x) => x.url);
      if (it) {
        result.lead = { ...it, section: sec.label, sectionId: sec.id };
        break;
      }
    }
  }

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
