import { fetchJson } from "./lib/http.js";

const WMO = [
  { codes: [0], label: "sereno", icon: "☀️" },
  { codes: [1], label: "prevalentemente sereno", icon: "🌤️" },
  { codes: [2], label: "parzialmente nuvoloso", icon: "⛅" },
  { codes: [3], label: "nuvoloso", icon: "☁️" },
  { codes: [45, 48], label: "nebbia", icon: "🌫️" },
  { codes: [51, 53, 55, 56, 57], label: "pioviggine", icon: "🌦️" },
  { codes: [61, 63, 65, 66, 67], label: "pioggia", icon: "🌧️" },
  { codes: [71, 73, 75, 77], label: "neve", icon: "🌨️" },
  { codes: [80, 81, 82], label: "rovesci", icon: "🌧️" },
  { codes: [85, 86], label: "rovesci di neve", icon: "🌨️" },
  { codes: [95, 96, 99], label: "temporale", icon: "⛈️" },
];

function describe(code) {
  const hit = WMO.find((w) => w.codes.includes(Number(code)));
  return hit || { label: "variabile", icon: "🌡️" };
}

export async function getWeather(cfg) {
  if (!cfg || cfg.enabled === false) return null;
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${cfg.latitude}&longitude=${cfg.longitude}` +
      "&current=temperature_2m,apparent_temperature,weather_code" +
      "&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code" +
      "&timezone=Europe%2FRome&forecast_days=1";
    const json = await fetchJson(url, { timeout: 12000, retries: 1 });
    const daily = json?.daily || {};
    const current = json?.current || {};
    const code = daily.weather_code?.[0] ?? current.weather_code;
    const d = describe(code);
    return {
      place: cfg.place || "",
      temp: current.temperature_2m ?? null,
      feels: current.apparent_temperature ?? null,
      min: daily.temperature_2m_min?.[0] ?? null,
      max: daily.temperature_2m_max?.[0] ?? null,
      rain: daily.precipitation_probability_max?.[0] ?? null,
      icon: d.icon,
      label: d.label,
    };
  } catch {
    return null;
  }
}
