type Model = { manufacturer: string; model: string };

const lettersAndDigits = (text: string) => text.replace(/[^A-Z0-9]/gi, '');

// Manufacturers are stored in capitals. Short words are mostly abbreviations.
const manufacturerName = (manufacturer: string) =>
  manufacturer.replace(/\p{L}{4,}/gu, (word) =>
    word
      .toLowerCase()
      .replace(/^mc(\p{L})/u, (_, letter) => `mc${letter.toUpperCase()}`)
      .replace(/^\p{L}/u, (letter) => letter.toUpperCase()),
  );

const mostCommon = (values: string[]) => {
  const counts = new Map<string, number>();
  values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  // The first of equally common ones, as sorting is stable
  return [...counts].sort(([, a], [, b]) => b - a)[0]?.[0];
};

/*
 * Name an aircraft type is known by, e.g. "Boeing 737-800" for B738. Of the
 * manufacturer with the most models, the one spelled like the designator or
 * the most common one. Null for special designators, which have no models.
 */
export const aircraftTypeName = (designator: string, models: Model[]) => {
  const manufacturer = mostCommon(models.map((model) => model.manufacturer));
  if (!manufacturer) return null;
  const names = models
    .filter((model) => model.manufacturer === manufacturer)
    .map(({ model }) => model);
  const shared = models.map(({ model }) => model);
  const name =
    names.find((model) => lettersAndDigits(model) === designator) ??
    mostCommon(shared.filter((model) => names.includes(model)))!;
  return name.toUpperCase().startsWith(manufacturer.toUpperCase())
    ? name
    : `${manufacturerName(manufacturer)} ${name}`;
};
