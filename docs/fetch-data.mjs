// Rebuilds world.json. Run: node docs/fetch-data.mjs
// World Bank data is CC BY 4.0. Currency codes come from Unicode CLDR.
import { writeFileSync } from "node:fs";

const WB = "https://api.worldbank.org/v2/country";
const get = async (url, tries = 3) => {
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    return await r.json();
  } catch (e) {
    if (tries > 1) return get(url, tries - 1);
    throw e;
  }
};
const now = new Date().getFullYear();
const series = { fx: "PA.NUS.FCRF", ppp: "PA.NUS.PPP", gdp: "NY.GDP.MKTP.CD", perHead: "NY.GDP.PCAP.CD", perHeadPpp: "NY.GDP.PCAP.PP.CD" };

const [countries, cldr, ...tables] = await Promise.all([
  get(`${WB}?format=json&per_page=400`),
  get("https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-core/supplemental/currencyData.json"),
  ...Object.values(series).map(id => get(`${WB}/all/indicator/${id}?format=json&per_page=5000&date=${now - 6}:${now}`)),
]);

const values = {};
Object.keys(series).forEach((key, i) => {
  for (const r of tables[i][1]) if (r.value > 0) ((values[r.countryiso3code] ??= {})[r.date] ??= {})[key] = r.value;
});

// Legal tender in the middle of the data year, since a country can change currency.
// Haiti lists both the gourde and the dollar: it is the dollar only if the rate is 1.
function currency(iso2, year, fx) {
  const day = `${year}-07-01`, list = cldr.supplemental.currencyData.region[iso2] ?? [];
  const codes = list.flatMap(o => Object.entries(o))
    .filter(([, d]) => d._tender !== "false" && (d._from ?? "0") <= day && (d._to ?? "9999") >= day)
    .sort((a, b) => (a[1]._from < b[1]._from ? 1 : -1));
  return codes.map(c => c[0]).find(c => c !== "USD" || Math.abs(fx - 1) < 0.01);
}

const rows = [], dropped = [];
for (const c of countries[1]) {
  if (c.region.value === "Aggregates") continue;
  const years = Object.entries(values[c.id] ?? {}).filter(([, v]) => Object.keys(series).every(k => v[k]));
  const [year, v] = years.sort((a, b) => b[0] - a[0])[0] ?? [];
  const cur = year && currency(c.iso2Code, year, v.fx);
  if (cur) rows.push({ id: c.id, name: c.name, cur, year: +year, ...v });
  else dropped.push(c.name);
}

// Countries that share a currency must have the same exchange rate. One that does not
// has a rate in some older unit, so its currency label would be wrong.
const median = a => a.sort((x, y) => x - y)[a.length >> 1];
const kept = rows.filter(r => {
  // The Bank publishes GDP per person at purchasing power on its own. If our rates do not
  // lead there, the exchange rate and PPP rate are in different units (Bulgaria in 2025:
  // leva and euros) or the official rate is not the one people get.
  const gap = (r.perHead * r.fx) / r.ppp / r.perHeadPpp - 1;
  if (Math.abs(gap) > 0.05) {
    dropped.push(`${r.name} (rates disagree with published purchasing power by ${Math.round(gap * 100)}%)`);
    return false;
  }
  const same = rows.filter(o => o.cur === r.cur && o.year === r.year).map(o => o.fx);
  const ok = Math.abs(r.fx / median(same) - 1) < 0.02;
  if (!ok) dropped.push(`${r.name} (rate does not match ${r.cur})`);
  return ok;
});
kept.sort((a, b) => a.name.localeCompare(b.name));
writeFileSync(new URL("world.json", import.meta.url), "[\n" + kept.map(r => JSON.stringify(r)).join(",\n") + "\n]\n");
console.log(`${kept.length} countries kept. Left out: ${dropped.join("; ")}`);
