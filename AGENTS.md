# Giornale Personale

## Descrizione
Giornale quotidiano personalizzato: raccoglie notizie da RSS e Bing News, le filtra e riassume con un LLM, genera una pagina HTML statica con archivio e invia un digest su Telegram ogni mattina alle 07:30.

## Stack
- Node.js 20+ (ESM), nessun build step
- `fast-xml-parser` (RSS/Atom), `yaml` (config)
- Gemini 2.5 Flash (default) o qualsiasi endpoint OpenAI-compatibile (Groq, OpenRouter, DeepSeek)
- GitHub Actions (cron) + GitHub Pages (hosting) + Telegram Bot API
- API senza chiave: CoinGecko, Yahoo Finance, OpenF1, Open-Meteo

## Struttura
```
config/config.yml      fonti, sezioni, sportelli ufficiali, mercati, sport (modificare qui, non il codice)
config/interests.md    profilo del lettore nel prompt
src/main.js            orchestrazione e CLI (--no-llm, --no-notify)
src/collect.js         fetch fonti, dedupe URL, assegnazione alle sezioni
src/lib/feed.js        parser RSS 2.0 / RDF / Atom + link Bing
src/lib/llm.js         adapter multi-provider con retry e JSON schema
src/lib/http.js        fetch con timeout/retry/concorrenza
src/markets.js         BTC + ETF con sparkline
src/sports.js          partite (API-Football opz.) + sessioni F1 (OpenF1)
src/tvguide.js         palinsesto TV (CampioneIT + CronacaPop) e canali specifici
src/schedule.js        orologio di Roma: pubblica / aspetta / passa il turno
src/weather.js         meteo Lissone (Open-Meteo)
src/summarize.js       3 prompt (notizie / sport / mercati) + fallback
src/render.js          HTML, archivio, PWA, CSS inline
src/publish.js         lettura di data/ e scrittura di public/ (condivisa)
src/redraw.js          rigenera l'HTML dalle edizioni esistenti (senza IA/Telegram)
src/notify.js          digest Telegram
data/                  JSON delle edizioni + seen.json
public/                output generato (gitignored)
```

## Comandi
- `npm run build` — edizione completa (IA + Telegram se configurati)
- `npm run build:dry` — senza IA e senza Telegram (test fonti)
- `npm run build:local` — con IA, senza Telegram
- `npm run redraw` — rigenera solo l'HTML da `data/` (nessuna IA, nessun Telegram); usato dopo modifiche al solo rendering
- `GIORNALE_NOW=2026-12-15T02:00:00Z node src/schedule.js` — prova l'orologio a freddo (nessuna attesa reale); `GIORNALE_TARGET=HH:MM` per spostare l'orario, `GIORNALE_BUDGET=minuti` per accorciare l'attesa, `GIORNALE_MODE=manual` per simulare il pulsante manuale

## Regole di progetto
- Le chiavi stanno solo in `.env` (locale) o GitHub Secrets. Mai nel codice o in `config/`.
- L'IA non genera mai URL: riceve `id` e restituisce `id + summary + why`. I link vengono dai dati reali.
- Eventi passati: l'editor riceve la data ISO del giorno e deve scartare gli eventi già avvenuti; le rassegne locali restano a 48h per evitare che annunci di eventi di ieri arrivino in prima pagina.
- Ogni fonte è isolata: un errore non blocca l'edizione.
- `data/` è la fonte di verità; `public/` è rigenerabile e non va committato.
- Dopo modifiche a `config/`: eseguire `npm run build:dry` e controllare i log delle fonti.
- Testare l'output aprendo `public/index.html` (desktop + larghezza mobile).
- UA globale = Safari: alcuni siti (aiscat.it) chiudono la connessione con UA Chrome. Non cambiarlo senza rifare `build:dry`.
- Con `LLM_PROVIDER=groq` il prompt viene compattato (5 articoli per sezione) perché il free tier ha 8k token/minuto; i 429 vengono ritentati con attesa.
- Gemini `2.5-flash` è il provider consigliato: schema JSON nativo, nessun problema di token.
- I canali TV non vanno inventati: `src/tvguide.js` usa CampioneIT e CronacaPop; le notizie e i diritti TV sono solo fallback. Il blocco "Oggi in TV" mostra la fonte accanto al canale.
- Bonus e bandi: leggere i feed ufficiali del Comune di Lissone (avvisi, assistenza sociale, bandi) e le rassegne mirate per Provincia MB e Regione Lombardia. Gli URL istituzionali stanno in `config/config.yml` → `utilityLinks` e non passano dall'IA.
- Impaginazione da volantino: `src/render.js` genera pagine a colonne con piega, ombra e numerazione; la modalità `Leggi` resta verticale e la preferenza è in `localStorage`. Nessun overflow orizzontale a 375/390/744 px.

## Pipeline
1. `collect.js`: RSS + Bing + dedupe (URL e titolo) + match per sezione (30h RSS, 96h Bing, 48h per le rassegne locali di Lissone, 30 giorni per le fonti istituzionali). Le finestre lunghe sui feed locali fanno comparire eventi già avvenuti: non rialzarle.
2. Markets/Sports/Weather in parallelo
3. `summarize.js`: 3 chiamate LLM (notizie / sport / mercati) con validazione per id; copertura minima di 1 voce per sezione; fallback per gruppo
4. `main.js`: scrive `data/YYYY-MM-DD.json`, aggiorna `seen.json`, rigenera tutte le pagine
5. `notify.js`: digest Telegram (< 4096 caratteri)

## Deploy
Workflow `.github/workflows/daily.yml`: cron ogni 30 minuti (`10,40 * * * *`) + `src/schedule.js`. GitHub Actions esegue i cron con ritardi imprevedibili (12-16h osservati), quindi niente attese/catene: ogni run controlla l'ora reale di Roma e pubblica solo nella finestra 07:15–12:30 (Roma) se `data/YYYY-MM-DD.json` non esiste. Il file `data/YYYY-MM-DD.json` è la guardia anti-doppione. `workflow_dispatch` con `mode=manual` pubblica subito (salta se l'edizione c'è già). Tutto su GitHub, nessun Mac richiesto.

Workflow `.github/workflows/deploy.yml`: scatta su `push` a `main` (e `workflow_dispatch`) e rigenera solo l'HTML da `data/` tramite `npm run redraw`, poi pubblica su Pages. Serve a applicare modifiche di impaginazione senza creare una nuova edizione né inviare un secondo messaggio Telegram. Condivide il gruppo di concorrenza `giornale-personale` con `daily.yml`, quindi i due workflow non sovrappongono mai il deploy.

## Sicurezza
- Repo pubblico: nessun segreto, pagine con `noindex`.
- Le chiavi Gemini/Groq trovate in `Storybook/settings/config.json` sono revocate/invalide: non riutilizzarle.
