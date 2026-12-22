import type { Product } from '../types';

export const PRODUCTS: Product[] = [
  {
    id: 'babyfox-milk-chocolate',
    name: 'Шоколад молочный Babyfox',
    brand: 'Babyfox',
    keywords: [
      'babyfox',
      'baby fox',
      'молочный шоколад',
      'шоколад',
      'много молока',
      'babyiox', // OCR может путать f с i
      'babvfox', // OCR может путать y с v
    ],
    ingredients:
      'Сахар, молоко сухое цельное, масло какао, какао тёртое, жир молочный, сыворотка молочная сухая, эмульгатор (соевый лецитин), ароматизатор натуральный (ваниль).',
    allergens: ['milk', 'soy'],
    traceAllergens: ['nuts', 'peanuts', 'gluten'],
  },
  {
    id: 'samokat-milk-32',
    name: 'Молоко «Самокат» 3,2%',
    brand: 'Самокат',
    keywords: [
      'самокат',
      'camokat', // латинская транслитерация
      'молоко',
      'mojoko', // латинская транслитерация
      '3,2%',
      '3.2%',
      '3,2 %',
      '3.2 %',
      '200 мл',
      '200 ml',
      'samokat', // английская транслитерация
      'молоко 3,2',
      'молоко 3.2',
    ],
    ingredients: 'Молоко цельное, молоко обезжиренное.',
    allergens: ['milk'],
    traceAllergens: [],
  },
  {
    id: 'frutonyanya-banana',
    name: 'Нектар «ФрутоНяня» Банан с мякотью',
    brand: 'ФрутоНяня',
    keywords: [
      'фруто няня',
      'фрутоняня',
      'фруто',
      'банан с мякотью',
      'банан',
      'нектар',
      'frutonyanya', // латинская транслитерация
      'fruto', // частичная транслитерация
      'banana', // английская версия
    ],
    ingredients:
      'Пюре из бананов, сахар, регулятор кислотности — кислота лимонная, вода специально подготовленная.',
    allergens: [],
    traceAllergens: [],
  },
];

// Поиск по точному или частичному названию (для тестовых кнопок)
export function findProductByName(query: string): Product | undefined {
  const normalized = query.toLowerCase().trim();
  return PRODUCTS.find(
    (p) =>
      p.name.toLowerCase().includes(normalized) ||
      p.keywords?.some((kw) => normalized.includes(kw)),
  );
}

// Поиск по распознанному с камеры тексту (OCR)
export function findProductByOCRText(rawOcrText: string): Product | null {
  if (!rawOcrText || rawOcrText.trim().length < 3) {
    return null;
  }

  // Нормализуем текст: приводим к нижнему регистру и убираем переносы строк
  const cleanText = rawOcrText
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

  let bestMatch: Product | null = null;
  let maxScore = 0;

  for (const product of PRODUCTS) {
    let score = 0;
    for (const keyword of product.keywords ?? []) {
      if (cleanText.includes(keyword.toLowerCase())) {
        // Даём больше очков за совпадение бренда
        score += keyword.toLowerCase() === product.brand.toLowerCase() ? 2 : 1;
      }
    }

    if (score > maxScore) {
      maxScore = score;
      bestMatch = product;
    }
  }

  return maxScore >= 1 ? bestMatch : null;
}
