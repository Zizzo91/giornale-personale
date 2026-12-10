import { fetchJson } from "./lib/http.js";

let yahooBlocked = false;

function sparkPath(values) {
  if (!values || values.length < 2) return "";
  const w = 100;
  const h = 28;
  const pad = 2;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  return values
    .map((v, i) => {
      const x = pad + (i / (values.length - 1)) * (w - pad * 2);
      const y = h - pad - ((v - min) / span) * (h - pad * 2);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

async function yahooChart(symbol) {
  if (yahooBlocked) return null;
  try {
    const json = await fetchJson(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1mo&interval=1d`,
      { timeout: 8000, retries: 0 }
    );
    const res = json?.chart?.result?.[0];
    const closes = (res?.indicators?.quote?.[0]?.close || []).filter((v) => typeof v === "number");
    return closes.length ? { closes, currency: res?.meta?.currency || null } : null;
  } catch (err) {
    if (err?.status === 429) yahooBlocked = true;
    return null;
  }
}

async function getCrypto(list) {
  if (!list.length) return [];
  const ids = list.map((c) => c.id).join(",");
  let prices = {};
  try {
    prices = await fetchJson(
      `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=eur&include_24hr_change=true`,
      { timeout: 15000, retries: 1 }
    );
  } catch {
    prices = {};
  }

  return Promise.all(
    list.map(async (c) => {
      const p = prices?.[c.id];
      let spark = "";
      try {
        const chart = await fetchJson(
          `https://api.coingecko.com/api/v3/coins/${c.id}/market_chart?vs_currency=eur&days=30&interval=daily`,
          { timeout: 12000, retries: 0 }
        );
        const values = (chart?.prices || []).map((x) => x[1]).filter((v) => typeof v === "number");
        spark = sparkPath(values.slice(-22));
      } catch {
        /* sparkline opzionale */
      }
      return {
        code: c.code || c.symbol || c.label || "",
        label: c.label,
        symbol: c.symbol || "",
        price: p?.eur ?? null,
        change: p?.eur_24h_change ?? null,
        currency: "EUR",
        spark,
      };
    })
  );
}

async function getEtf(entry) {
  const base = {
    code: entry.short || entry.symbol || entry.isin || "",
    symbol: entry.short || entry.symbol || entry.isin || "",
    label: entry.label,
    short: entry.short || entry.symbol || "",
    price: null,
    change: null,
    currency: "EUR",
    spark: "",
    asOf: null,
  };

  // 1) justETF: prezzo e variazione ufficiali, gratis e senza chiave (per ISIN)
  if (entry.isin) {
    try {
      const json = await fetchJson(
        `https://www.justetf.com/api/etfs/${entry.isin}/quote?currency=EUR&locale=it`,
        { timeout: 15000, retries: 1 }
      );
      const price = json?.latestQuote?.raw ?? null;
      const prev = json?.previousQuote?.raw ?? null;
      const change =
        json?.dtdPrc?.raw ?? (price != null && prev ? ((price - prev) / prev) * 100 : null);
      if (price != null) {
        Object.assign(base, {
          price,
          change,
          asOf: json?.latestQuoteDate || null,
          currency: "EUR",
        });
      }
    } catch {
      /* si prova Yahoo */
    }
  }

  // 2) Yahoo: fallback per il prezzo + sparkline (endpoint non ufficiale)
  if (entry.symbol) {
    const chart = await yahooChart(entry.symbol);
    if (chart?.closes?.length) {
      if (base.price == null) {
        const closes = chart.closes;
        const price = closes[closes.length - 1];
        const prev = closes.length > 1 ? closes[closes.length - 2] : price;
        Object.assign(base, {
          price,
          change: prev ? ((price - prev) / prev) * 100 : 0,
          currency: chart.currency || "EUR",
        });
      }
      base.spark = sparkPath(chart.closes.slice(-22));
    }
  }

  return base;
}

export async function getMarkets(config) {
  const cryptoList = config?.markets?.crypto || [];
  const etfList = config?.markets?.etfs || [];
  const [crypto, etfs] = await Promise.all([
    getCrypto(cryptoList),
    Promise.all(etfList.map((e) => getEtf(e))),
  ]);
  return { crypto, etfs, drivers: { crypto: "", etf: "", perSymbol: {} } };
}
