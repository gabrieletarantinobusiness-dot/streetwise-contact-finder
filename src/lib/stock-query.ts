/** Maps an Italian business category to an English stock search (Pixabay works best in English). */
const QUERIES: [RegExp, string][] = [
  [/pizz/i, "pizza oven"], [/sushi|giappon/i, "sushi"], [/gelat/i, "gelato"], [/pasticc|panific|forno|panett/i, "bakery pastry"],
  [/bar\b|caff/i, "coffee shop barista"], [/pub\b|birr/i, "craft beer pub"], [/enotec|vino|wine/i, "wine bar"],
  [/ristorant|trattoria|osteria/i, "italian restaurant food"], [/macell/i, "butcher shop"], [/barbier/i, "barber shop"],
  [/parrucch/i, "hair salon"], [/estetic|beauty|spa\b/i, "beauty spa treatment"], [/unghie|nail/i, "nail salon manicure"],
  [/tatu|tattoo/i, "tattoo artist"], [/dentist|odont/i, "dentist clinic"], [/fisioterap/i, "physiotherapy"],
  [/palestr|fitness|gym/i, "gym workout"], [/veterin/i, "veterinarian"], [/farmac/i, "pharmacy"], [/ottic/i, "optician glasses"],
  [/nutrizion|dietolog|dietist/i, "healthy nutrition food"],
  [/medic|clinic|studio/i, "medical clinic"], [/idraul/i, "plumber"], [/elettric/i, "electrician"], [/meccanic|officin|auto/i, "car mechanic garage"],
  [/falegn|legno/i, "carpenter woodwork"], [/edil|muratore|costruz/i, "construction worker"], [/fior/i, "florist flowers"],
  [/pulizi/i, "cleaning service"], [/imbianc|pittur/i, "house painter"], [/fabbr/i, "locksmith metal work"],
];
export function stockQuery(category: string): string {
  return QUERIES.find(([re]) => re.test(category))?.[1] ?? (category.trim().slice(0, 60) || "local shop");
}
