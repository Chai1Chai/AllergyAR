import type { Product, AllergenKey, ScanResult } from '../types';
import { getSynonyms } from '../data/allergens';

function containsSynonym(text: string, synonyms: string[]): boolean {
  const lower = text.toLowerCase();
  return synonyms.some((s) => lower.includes(s.toLowerCase()));
}

export function scanProduct(
  product: Product,
  selectedAllergens: AllergenKey[],
): ScanResult {
  const { ingredients, allergens: productAllergens, traceAllergens } = product;

  const matchedAllergens: AllergenKey[] = [];
  const matchedTraceAllergens: AllergenKey[] = [];

  // Прямое совпадение по полям продукта
  for (const a of selectedAllergens) {
    if (productAllergens.includes(a)) {
      matchedAllergens.push(a);
    }
    if (traceAllergens.includes(a)) {
      matchedTraceAllergens.push(a);
    }
  }

  // Проверка синонимов в составе
  for (const a of selectedAllergens) {
    const syns = getSynonyms(a);
    if (containsSynonym(ingredients, syns) && !matchedAllergens.includes(a)) {
      matchedAllergens.push(a);
    }
  }

  let status: 'safe' | 'danger' | 'trace' = 'safe';
  if (matchedAllergens.length > 0) {
    status = 'danger';
  } else if (matchedTraceAllergens.length > 0) {
    status = 'trace';
  }

  return {
    product,
    status,
    matchedAllergens,
    matchedTraceAllergens,
  };
}
