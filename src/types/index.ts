export type AllergenKey =
  | 'milk'
  | 'eggs'
  | 'peanuts'
  | 'nuts'
  | 'gluten'
  | 'soy'
  | 'fish'
  | 'seafood';

export interface AllergenInfo {
  key: AllergenKey;
  label: string;
  synonyms: string[];
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  imageUrl?: string;
  ingredients: string;
  allergens: AllergenKey[];
  traceAllergens: AllergenKey[];
  barcode?: string;
  keywords?: string[];
}

export interface AllergenProfile {
  selectedAllergens: AllergenKey[];
  updatedAt: string;
}

export type ScanResult = {
  product: Product | null;
  status: 'safe' | 'danger' | 'trace';
  matchedAllergens: AllergenKey[];
  matchedTraceAllergens: AllergenKey[];
};

export type RootStackParamList = {
  Splash: undefined;
  Welcome: undefined;
  AllergenProfile: undefined;
  Scanner: undefined;
};
