// Free, key-less travel data from the public-APIs catalogue:
//  - Open-Meteo historical archive → real temperatures / snow for the travel month
// Results are cached in memory per server instance.

const monthIndex: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

const places = [
  { name: "Srinagar", lat: 34.08, lon: 74.8 },
  { name: "Gulmarg", lat: 34.05, lon: 74.38 },
  { name: "Pahalgam", lat: 34.01, lon: 75.32 },
];

const cache = new Map<string, { at: number; text: string }>();

export async function climateFor(monthLabel: string): Promise<string> {
  const m = monthIndex[monthLabel.trim().slice(0, 3).toLowerCase()];
  if (!m) return "No season data.";
  const hit = cache.get(String(m));
  if (hit && Date.now() - hit.at < 7 * 24 * 3600 * 1000) return hit.text;

  const now = new Date();
  const year = m < now.getMonth() + 1 ? now.getFullYear() : now.getFullYear() - 1;
  const start = `${year}-${String(m).padStart(2, "0")}-01`;
  const end = new Date(Date.UTC(year, m, 0)).toISOString().slice(0, 10);

  try {
    const url =
      `https://archive-api.open-meteo.com/v1/archive?latitude=${places.map((p) => p.lat).join(",")}` +
      `&longitude=${places.map((p) => p.lon).join(",")}&start_date=${start}&end_date=${end}` +
      `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum&timezone=Asia%2FKolkata`;
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error(String(res.status));
    const json = (await res.json()) as
      | { daily: Record<string, (number | null)[]> }[]
      | { daily: Record<string, (number | null)[]> };
    const list = Array.isArray(json) ? json : [json];
    const avg = (a: (number | null)[]) => {
      const v = a.filter((x): x is number => x != null);
      return v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0;
    };
    const sum = (a: (number | null)[]) => a.reduce<number>((s, x) => s + (x ?? 0), 0);
    const text = list
      .map((loc, i) => {
        const d = loc.daily;
        return (
          `${places[i].name}: highs ~${Math.round(avg(d.temperature_2m_max))}°C, lows ~${Math.round(avg(d.temperature_2m_min))}°C, ` +
          `rain ${Math.round(sum(d.precipitation_sum))} mm, snow ${Math.round(sum(d.snowfall_sum))} cm over the month`
        );
      })
      .join("; ");
    cache.set(String(m), { at: Date.now(), text });
    return text;
  } catch {
    return "Season data unavailable — use general Kashmir climate knowledge.";
  }
}
