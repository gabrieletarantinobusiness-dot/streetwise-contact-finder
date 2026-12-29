// Pure rule: given web search results for a business, pick the URL that is
// plausibly the business's own website (not a directory, social or map page).
const NOT_OWN_SITE = /(^|\.)(google\.|goo\.gl|youtube\.com|facebook\.com|fb\.com|instagram\.com|tiktok\.com|linkedin\.com|twitter\.com|x\.com|tripadvisor\.|thefork\.|booking\.|trustpilot\.|paginegialle\.|paginebianche\.|yelp\.|justeat\.|deliveroo\.|glovoapp\.|ubereats\.|virgilio\.|tuttocitta\.|cylex|hotfrog|infobel|misterimprese|prontopro|restaurantguru|wikipedia\.org|amazon\.|subito\.it|kijiji|2spaghi|quandoo|opentable|dovemangiare|zomato|groupon|treatwell|uala\.|miodottore|idealista|immobiliare)/i;

/** True for an http(s) URL outside directories, social networks and map/aggregator sites. */
export function isOwnWebsite(url: string): boolean {
  try {
    const parsed = new URL(url);
    return /^https?:$/.test(parsed.protocol) && !NOT_OWN_SITE.test(parsed.hostname);
  } catch {
    return false;
  }
}

const STOP = new Set(["di", "da", "del", "della", "la", "il", "lo", "le", "i", "gli", "e", "srl", "snc", "sas", "spa", "ristorante", "pizzeria", "bar", "the", "and", "&"]);

const tokens = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((t) => t.length >= 3 && !STOP.has(t));

export function pickOwnWebsite(name: string, results: { url: string; title?: string }[]): string | undefined {
  const nameTokens = tokens(name);
  if (!nameTokens.length) return undefined;
  for (const r of results) {
    let host: string;
    try {
      const u = new URL(r.url);
      if (!/^https?:$/.test(u.protocol)) continue;
      host = u.hostname.replace(/^www\./, "");
    } catch { continue; }
    if (NOT_OWN_SITE.test(host)) continue;
    const hostFlat = host.replace(/[^a-z0-9]/g, "");
    // The domain itself must carry a distinctive word of the business name.
    if (nameTokens.some((t) => hostFlat.includes(t))) return `https://${host}`;
  }
  return undefined;
}
