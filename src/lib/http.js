// Safari: alcuni siti (es. aiscat.it) chiudono la connessione con UA Chrome.
export const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15";

export function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/** GET testuale con timeout e retry. */
export async function fetchText(url, opts = {}) {
  const { timeout = 20000, retries = 2, headers = {}, accept = "*/*" } = opts;
  let lastErr;
  let lastStatus = 0;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    try {
      const res = await fetch(url, {
        signal: ctrl.signal,
        redirect: "follow",
        headers: {
          "User-Agent": UA,
          Accept: accept,
          "Accept-Language": "it-IT,it;q=0.9,en;q=0.5",
          ...headers,
        },
      });
      if (!res.ok) {
        lastStatus = res.status;
        const err = new Error(`HTTP ${res.status}`);
        err.status = res.status;
        throw err;
      }
      return await res.text();
    } catch (err) {
      lastErr = err;
      if (attempt < retries) await sleep(lastStatus === 429 ? 1500 : 500 * (attempt + 1));
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr;
}

export async function fetchJson(url, opts = {}) {
  const txt = await fetchText(url, { ...opts, accept: "application/json" });
  return JSON.parse(txt);
}

/** Esegue fn su items con concorrenza limitata; non lancia mai. */
export async function pool(items, limit, fn) {
  const out = new Array(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      try {
        out[idx] = await fn(items[idx], idx);
      } catch (err) {
        out[idx] = { __error: err };
      }
    }
  });
  await Promise.all(workers);
  return out;
}
