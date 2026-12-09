/**
 * Adapter LLM multi-provider.
 * Gemini (default, free tier) + qualsiasi endpoint OpenAI-compatibile
 * (Groq, OpenRouter, DeepSeek). Nessuna chiave viene mai loggata.
 */

const DEFAULTS = {
  gemini: { model: "gemini-2.5-flash" },
  groq: { model: "openai/gpt-oss-120b", base: "https://api.groq.com/openai/v1" },
  openrouter: { model: "google/gemini-2.0-flash-exp:free", base: "https://openrouter.ai/api/v1" },
  deepseek: { model: "deepseek-chat", base: "https://api.deepseek.com" },
};

const ORDER = [
  ["gemini", "GEMINI_API_KEY"],
  ["groq", "GROQ_API_KEY"],
  ["openrouter", "OPENROUTER_API_KEY"],
  ["deepseek", "DEEPSEEK_API_KEY"],
];

let brokenProvider = null;

export function providerInfo() {
  const forced = process.env.LLM_PROVIDER?.trim().toLowerCase();
  const chosen = forced
    ? ORDER.find(([name]) => name === forced)
    : ORDER.find(([, env]) => process.env[env]);
  if (!chosen) return null;
  const [name, env] = chosen;
  const key = process.env[env];
  if (!key) return null;
  return {
    name,
    key,
    model: process.env.LLM_MODEL || DEFAULTS[name].model,
  };
}

export function isLLMEnabled() {
  return Boolean(providerInfo());
}

async function postJson(url, body, headers = {}, timeout = 90000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(url, {
      method: "POST",
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      /* non-JSON */
    }
    if (!res.ok) {
      const msg =
        json?.error?.message || json?.error?.status || text.slice(0, 200) || `HTTP ${res.status}`;
      const err = new Error(msg);
      err.status = res.status;
      const header = Number(res.headers.get("retry-after"));
      const match = /try again in ([\d.]+)s/i.exec(msg);
      err.retryAfter = Number.isFinite(header) && header > 0 ? header : match ? Number(match[1]) : null;
      throw err;
    }
    return json;
  } finally {
    clearTimeout(timer);
  }
}

function parseMaybeJson(text) {
  if (!text) throw new Error("risposta vuota");
  let t = String(text).trim();
  t = t.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  try {
    return JSON.parse(t);
  } catch {
    const start = t.indexOf("{");
    const end = t.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(t.slice(start, end + 1));
    throw new Error("JSON non valido");
  }
}

async function callGemini({ provider, prompt, schema, temperature, maxTokens }) {
  const base = {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
  };
  const gen = {
    temperature,
    maxOutputTokens: maxTokens,
    responseMimeType: "application/json",
    ...(schema ? { responseSchema: schema } : {}),
  };

  const variants = [
    { ...base, generationConfig: { ...gen, thinkingConfig: { thinkingBudget: 0 } } },
    { ...base, generationConfig: { ...gen } },
    { ...base, generationConfig: { temperature, maxOutputTokens: maxTokens } },
  ];

  let lastErr;
  for (const body of variants) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${provider.model}:generateContent?key=${provider.key}`;
      const json = await postJson(url, body);
      const cand = json?.candidates?.[0];
      if (cand?.finishReason && !["STOP", "MAX_TOKENS"].includes(cand.finishReason)) {
        throw new Error(`finishReason ${cand.finishReason}`);
      }
      const text = (cand?.content?.parts || []).map((p) => p.text || "").join("");
      return parseMaybeJson(text);
    } catch (err) {
      lastErr = err;
      if (err.status && err.status !== 400) break;
    }
  }
  throw lastErr;
}

async function callOpenAI({ provider, prompt, temperature, maxTokens }) {
  const base = {
    model: provider.model,
    messages: [
      { role: "system", content: "Rispondi sempre e solo con un oggetto JSON valido, senza testo attorno." },
      { role: "user", content: prompt },
    ],
    temperature,
    max_tokens: maxTokens,
  };

  const variants = [
    { ...base, response_format: { type: "json_object" } },
    { ...base },
  ];

  let lastErr;
  for (const body of variants) {
    try {
      const headers = { Authorization: `Bearer ${provider.key}` };
      if (provider.name === "openrouter") {
        headers["HTTP-Referer"] = "https://github.com/giornale-personale";
        headers["X-Title"] = "Giornale Personale";
      }
      const json = await postJson(`${DEFAULTS[provider.name].base}/chat/completions`, body, headers);
      const choice = json?.choices?.[0];
      if (choice?.finish_reason === "length") {
        throw new Error("risposta troncata: aumenta maxTokens");
      }
      return parseMaybeJson(choice?.message?.content);
    } catch (err) {
      lastErr = err;
      if (err.status && err.status !== 400) break;
    }
  }
  throw lastErr;
}

/** Esegue una richiesta e restituisce l'oggetto JSON parsato. */
export async function completeJSON({ prompt, schema, temperature = 0.2, maxTokens = 4096, label = "llm" }) {
  const provider = providerInfo();
  if (!provider) throw new Error("nessun provider LLM configurato");
  if (brokenProvider) throw new Error(`provider ${brokenProvider.name} non disponibile (${brokenProvider.reason})`);
  const started = Date.now();
  let lastErr;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const data =
        provider.name === "gemini"
          ? await callGemini({ provider, prompt, schema, temperature, maxTokens })
          : await callOpenAI({ provider, prompt, temperature, maxTokens });
      const ms = Date.now() - started;
      return {
        data,
        meta: { provider: provider.name, model: provider.model, ms, label, promptChars: prompt.length },
      };
    } catch (err) {
      lastErr = err;
      const msg = String(err?.message || err);
      // Limite di richieste al minuto (Groq free, Gemini free): aspetto e riprovo.
      if (err?.status === 429 || err?.status === 503) {
        const wait = Math.min(Math.max(err.retryAfter || 20, 10), 70);
        await new Promise((r) => setTimeout(r, wait * 1000));
        continue;
      }
      // Chiave sbagliata o revocata: inutile riprovare per le altre sezioni.
      if (
        err?.status === 401 ||
        err?.status === 403 ||
        /api key|invalid key|unauthorized|permission denied/i.test(msg)
      ) {
        brokenProvider = { name: provider.name, reason: msg.slice(0, 120) };
      }
      throw err;
    }
  }
  throw lastErr;
}

export function providerFailure() {
  return brokenProvider;
}
