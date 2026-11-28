const catalogUrl = import.meta.env.BASE_URL + 'cnf-foods-2026.json';
const commonFoods = [4523, 842, 1704, 4497, 1414, 1696, 2363, 2375, 3390, 3393, 3404, 4067, 4490, 4517, 130, 6979];
const ignoredWords = new Set(['a', 'and', 'in', 'of', 'the', 'with']);
let catalogRequest;

function normalize(value) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

export function loadFoodCatalog() {
  catalogRequest ??= fetch(catalogUrl).then(response => {
    if (!response.ok) throw new Error('Food catalog unavailable');
    return response.json();
  }).then(rows => rows.map(([code, name, aliases, calories, protein, carbs, fat, fibre, cupGrams]) => {
    const normalizedName = normalize(name);
    return { code, name, calories, protein, carbs, fat, fibre, cupGrams, normalizedName,
      words: normalize(name + ' ' + aliases).split(' '),
      commonOrder: commonFoods.indexOf(code),
    };
  })).catch(error => {
    catalogRequest = undefined;
    throw error;
  });
  return catalogRequest;
}

export function searchFoods(catalog, query) {
  const phrase = normalize(query);
  const words = phrase.split(' ').filter(word => word && !ignoredWords.has(word));
  if (!words.length) {
    return query.trim() ? [] : commonFoods.slice(0, 3).map(code => catalog.find(item => item.code === code)).filter(Boolean);
  }

  // All words must match, in any order. Aliases cover e.g. "pasta" for spaghetti.
  const matches = [];
  for (const item of catalog) {
    let partials = 0;
    for (const word of words) {
      if (item.words.includes(word)) continue;
      if (item.words.some(candidate => candidate.startsWith(word) || word === candidate + 's')) partials++;
      else { partials = Infinity; break; }
    }
    if (!Number.isFinite(partials)) continue;
    const exact = item.normalizedName === phrase;
    const common = item.commonOrder >= 0;
    const begins = item.normalizedName.startsWith(phrase);
    const contains = item.normalizedName.includes(phrase);
    const rank = exact ? 0 : common && !partials ? 1 : begins ? 2 : contains ? 3 : 4;
    matches.push({ item, rank, partials });
  }
  return matches.sort((a, b) => a.rank - b.rank || a.partials - b.partials ||
    (a.rank === 1 ? a.item.commonOrder - b.item.commonOrder : a.item.name.length - b.item.name.length) ||
    a.item.name.localeCompare(b.item.name) || a.item.code - b.item.code).map(({ item }) => item);
}
