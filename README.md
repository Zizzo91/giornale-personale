# Giornale Personale

Un giornale quotidiano su misura: ogni mattina alle **07:30** arriva su **Telegram** un digest con le notizie che ti interessano davvero, con il link a una **pagina HTML** pubblicata su GitHub Pages (archivio incluso).

Tutto **gratis**: GitHub Actions per l'esecuzione, Gemini free tier (o Groq/OpenRouter/DeepSeek) per i riassunti, Telegram per la consegna, GitHub Pages per l'hosting.

## Come funziona

```
cron GitHub (ogni 12h)
   └─ orologio di Roma: aspetta le 07:30 (i cron GitHub arrivano con ore di ritardo)
      └─ scarica ~40 fonti (RSS + Bing News) + API (CoinGecko, Yahoo, OpenF1, Open-Meteo)
         └─ deduplica e assegna ogni notizia alla sezione giusta
            └─ l'IA sceglie, riassume e spiega "perché conta per te"
               └─ genera HTML (oggi + archivio) e lo pubblica su Pages
                  └─ invia il digest su Telegram
```

Punti chiave:

- **Niente link inventati**: l'IA riceve gli articoli con un `id` e restituisce solo `id + riassunto`. Titolo, fonte e URL vengono dai dati reali.
- **Degradazione elegante**: se l'IA è giù, l'edizione esce lo stesso con i titoli RSS. Se una fonte è giù, le altre continuano.
- **Archivio reale**: ogni edizione è un file `data/YYYY-MM-DD.json`; l'HTML viene rigenerato dallo storico.

## Struttura

```
config/config.yml      fonti, sezioni, mercati, sport
config/interests.md    il profilo del lettore usato dall'IA
src/collect.js         download + dedupe + assegnazione alle sezioni
src/summarize.js       prompt e orchestrazione IA (3 chiamate)
src/markets.js         BTC (CoinGecko) + ETF (Yahoo Finance)
src/sports.js          partite (API-Football, opzionale) + sessioni F1 (OpenF1)
src/tvguide.js         palinsesto TV (CampioneIT + CronacaPop)
src/weather.js         meteo (Open-Meteo)
src/schedule.js        orologio di Roma: pubblica, aspetta o passa il turno
src/render.js          HTML, archivio, PWA
src/notify.js          messaggio e invio Telegram
data/                  edizioni JSON + seen.json
public/                output generato (non committato)
```

## Avvio locale

```bash
cd "Giornale Personale"
npm install
cp .env.example .env      # poi compila le chiavi
npm run build:dry         # niente IA, niente Telegram: solo per provare
npm run build             # completo (se .env è compilato)
open public/index.html
```

`npm run build:dry` è il modo più veloce per vedere se le fonti rispondono.

## Chiavi e secret

### Telegram (2 minuti)

1. Su Telegram cerca **@BotFather** → `/newbot` → scegli un nome → ottieni il **token**.
2. Apri il tuo bot e mandagli un messaggio qualsiasi.
3. Apri `https://api.telegram.org/bot<TOKEN>/getUpdates` e copia `"chat":{"id":...}`.
4. Metti `TELEGRAM_TOKEN` e `TELEGRAM_CHAT_ID` in `.env` (locale) o nei **GitHub Secrets** (produzione).

### IA

Consigliato **Gemini** (free tier): https://aistudio.google.com/apikey → `GEMINI_API_KEY`.

Alternative supportate senza cambiare codice: `GROQ_API_KEY` (default `openai/gpt-oss-120b`), `OPENROUTER_API_KEY`, `DEEPSEEK_API_KEY`.
Forzare un provider: `LLM_PROVIDER=gemini|groq|openrouter|deepseek`.

> ⚠️ Le chiavi Gemini e Groq presenti in `Storybook/settings/config.json` risultano **revocate/invalide** (Gemini: "reported as leaked"). Creane di nuove e non committarle mai.

### Opzionali

- `FOOTBALL_API_KEY` — orari ufficiali delle partite (free 100 req/giorno su https://dashboard.api-football.com/). Senza chiave, gli orari vengono ricavati dagli articoli. Cosa entra nel calendario si regola in `config/config.yml` → `sports.football`: `teams` (sempre), `europeanLeagues` + `italianTeams` (coppe europee solo con una squadra italiana). Una chiave non valida non blocca l'edizione: compare `✗ Partite (api-football): HTTP 403` nei log.
- `SITE_URL` — se il repo non è `owner/repo` standard, indica l'URL di Pages.

## Mettere online (GitHub)

1. Crea un repo **pubblico** `giornale-personale` e pusha questo contenuto.
2. **Settings → Pages → Source: GitHub Actions**.
3. **Settings → Secrets and variables → Actions**: aggiungi `GEMINI_API_KEY`, `TELEGRAM_TOKEN`, `TELEGRAM_CHAT_ID` (e gli opzionali).
4. **Actions → Giornale personale → Run workflow** per la prima edizione.
5. Dalla seconda mattina arriva da solo alle 07:30.

Il primo deploy pubblica su `https://<utente>.github.io/giornale-personale/`.

> Il repo deve essere pubblico perché GitHub Pages gratuito non supporta i repo privati. Non mettere mai chiavi nel codice: solo nei Secrets. Le pagine hanno `noindex`, quindi non finiscono su Google.

## Personalizzare

- **Aggiungere una fonte**: in `config/config.yml`, sotto `sources`. Per i siti senza RSS usa `type: bing` con una query (`site:dominio.it argomento`).
- **Aggiungere una sezione**: aggiungi la voce in `sections` con `match` (parole chiave) e una fonte con `sections: [nuova-sezione]`.
- **Cambiare priorità**: l'ordine di `sections` è l'ordine in pagina.
- **Escludere argomenti**: aggiungi parole in `exclude` della sezione, o modifica `config/interests.md`.
- **Mercati**: aggiungi ticker Yahoo in `markets.etfs`.

Dopo ogni modifica: `npm run build:dry`.

## Note tecniche

- **Fonti senza RSS** (MonzaToday, Il Vibonese, Comingsoon, INPS, Regione Lombardia) sono coperte da Bing News RSS, che restituisce link diretti all'articolo.
- **Finestre temporali**: i feed RSS usano 30 ore, le rassegne Bing 96 ore (alcune query locali 7 giorni), il feed del Comune di Lissone 30 giorni perché pubblica a intermittenza. Il file `data/seen.json` evita di ripetere per 7 giorni la stessa notizia.
- **Canali TV**: ogni mattina `src/tvguide.js` legge il palinsesto pubblico di CampioneIT (`t.me/s/CampioneIT`) e l'articolo "Sport in TV oggi" di CronacaPop (`cpop.it`), che pubblica i canali prima delle 07:30. I due elenchi vengono uniti: CampioneIT ha la precedenza, CronacaPop completa gli eventi a cui manca l'emittente. Il canale trovato dalle notizie e i diritti TV della competizione (`sports.football.competitionChannels`, `sports.f1.defaultChannel`) restano come ultima riserva. La pagina mostra la fonte accanto al canale. CronacaPop risponde 403 al TLS di Node dai runner: in quel caso la stessa pagina viene letta con `curl`.
- **Orario di consegna**: i cron di GitHub Actions (`schedule`) partono anche 12-16 ore dopo l'orario richiesto, quindi l'ora del cron non è affidabile. Il workflow parte ogni 12 ore (05:00 e 17:00 UTC) e `src/schedule.js` guarda l'ora reale di Roma: se è il momento pubblica; se manca poco aspetta lui (a blocchi, con log ogni 30'); se manca troppo tempo avvia un altro run (`workflow_dispatch` con `mode=chain`) e gli passa il turno. Ogni run del cron "semina" la catena; gli anelli si fermano se mancano più di 19 ore, così non girano a vuoto. La catena pubblica alle 07:25 di Roma e salta se `data/YYYY-MM-DD.json` esiste già. `workflow_dispatch` con `mode=manual` pubblica subito. Tutto su GitHub: non serve il computer acceso.
- **Yahoo Finance** è un endpoint non ufficiale: se cambia, i prezzi ETF mostrano `n/d` ma il resto funziona.

## Manutenzione

- **Non è arrivato niente**: apri Actions → "Giornale personale" → *Run workflow* (`mode=manual`) e l'edizione parte subito.
- Una fonte morta: la vedi nei log (`✗ nome: HTTP 404`). Sostituiscila in `config.yml`.
- Un feed cambia formato: `src/lib/feed.js` gestisce RSS 2.0, RDF e Atom.
- L'IA costa zero fino a ~250 richieste/giorno su Gemini; qui se ne fanno 3.
