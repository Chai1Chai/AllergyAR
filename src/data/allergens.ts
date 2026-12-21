import type { AllergenInfo, AllergenKey } from '../types';
export type { AllergenKey } from '../types';

export const ALLERGENS: AllergenInfo[] = [
  {
    key: 'milk',
    label: 'Молоко / лактоза',
    synonyms: [
      'молоко',
      'сухое молоко',
      'лактоза',
      'казеин',
      'сыворотка',
      'сливки',
      'молочный сахар',
      'масло сливочное',
      'кефир',
      'творог',
      'сыр',
      'йогурт',
    ],
  },
  {
    key: 'eggs',
    label: 'Яйца',
    synonyms: ['яйца', 'яйцо', 'яичный порошок', 'альбумин', 'лизоцим', 'яичный белок'],
  },
  {
    key: 'peanuts',
    label: 'Арахис',
    synonyms: ['арахис', 'арахисовое масло', 'арахисовая паста', 'земляной орех'],
  },
  {
    key: 'nuts',
    label: 'Орехи',
    synonyms: [
      'орехи',
      'миндаль',
      'грецкий орех',
      'кешю',
      'фундук',
      'фисташка',
      'бразильский орех',
      'макадамия',
      'ореховая паста',
      'ореховое масло',
    ],
  },
  {
    key: 'gluten',
    label: 'Глютен / пшеница',
    synonyms: [
      'пшеница',
      'глютен',
      'пшеничная мука',
      'овёс',
      'ячмень',
      'рожь',
      'хлеб',
      'макароны',
      'манная крупа',
    ],
  },
  {
    key: 'soy',
    label: 'Соя',
    synonyms: ['соя', 'соевый соус', 'тофу', 'соевый белок', 'соевый лецитин', 'соевые бобы'],
  },
  {
    key: 'fish',
    label: 'Рыба',
    synonyms: ['рыба', 'рыбный белок', 'рыбный соус', 'икра', 'рыбный бульон'],
  },
  {
    key: 'seafood',
    label: 'Морепродукты',
    synonyms: [
      'морепродукты',
      'креветки',
      'крабы',
      'мидии',
      'устрицы',
      'кальмары',
      'осьминог',
      'ломарды',
      'лангустины',
    ],
  },
];

export const ALLERGEN_BY_KEY: Record<AllergenKey, AllergenInfo> = ALLERGENS.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<AllergenKey, AllergenInfo>,
);

export function getAllergenLabel(key: AllergenKey): string {
  return ALLERGEN_BY_KEY[key]?.label ?? key;
}

export function getSynonyms(key: AllergenKey): string[] {
  return ALLERGEN_BY_KEY[key]?.synonyms ?? [];
}
