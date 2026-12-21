import type { Product, AllergenKey } from '../types';

export const PRODUCTS: Product[] = [
  {
    id: 'prod-001',
    name: 'Молочный шоколад',
    brand: 'Алёнка',
    ingredients: 'Сахар, какао-масло, цельное молоко, сухое молоко, какао-порошок, эмульгатор лецитин (соя), ванилин.',
    allergens: ['milk'],
    traceAllergens: ['nuts'],
    barcode: '4601234567890',
  },
  {
    id: 'prod-002',
    name: 'Яблочный сок',
    brand: 'Добрый',
    ingredients: 'Яблочный сок 100%, яблочный концентрат, питьевая вода, лимонная кислота (регулятор кислотности).',
    allergens: [],
    traceAllergens: [],
    barcode: '4601234567891',
  },
  {
    id: 'prod-003',
    name: 'Овсяное печенье',
    brand: 'Южный',
    ingredients: 'Пшеничная мука, овсяные хлопья, сахар, растительное масло, яйца, сода, соль.',
    allergens: ['gluten', 'eggs'],
    traceAllergens: ['nuts'],
    barcode: '4601234567892',
  },
];

export function findProductByBarcode(barcode: string): Product | undefined {
  return PRODUCTS.find((p) => p.barcode === barcode);
}

export function findProductByName(name: string): Product | undefined {
  return PRODUCTS.find((p) => p.name.toLowerCase() === name.toLowerCase());
}
