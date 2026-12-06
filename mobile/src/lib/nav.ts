import { router } from 'expo-router';

import type { FoodHit } from './types';

/** Opens the add-food sheet for a search, recent or barcode hit. */
export function openAddFood(hit: FoodHit, grams?: number) {
  router.push({
    pathname: '/add-food',
    params: { hit: JSON.stringify(hit), grams: grams ? String(grams) : '' },
  });
}
