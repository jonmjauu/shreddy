export type Macros = {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
};

type Per100 = Macros;

/** Nutrition for `grams` of a food whose values are per 100 g. */
export function portion(food: Per100, grams: number): Macros {
  const f = grams / 100;
  return {
    kcal: Math.round(food.kcal * f),
    proteinG: Math.round(food.proteinG * f * 10) / 10,
    carbsG: Math.round(food.carbsG * f * 10) / 10,
    fatG: Math.round(food.fatG * f * 10) / 10,
  };
}

export function sum(items: Macros[]): Macros {
  const t = items.reduce(
    (a, b) => ({
      kcal: a.kcal + b.kcal,
      proteinG: a.proteinG + b.proteinG,
      carbsG: a.carbsG + b.carbsG,
      fatG: a.fatG + b.fatG,
    }),
    { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 },
  );
  return {
    kcal: Math.round(t.kcal),
    proteinG: Math.round(t.proteinG),
    carbsG: Math.round(t.carbsG),
    fatG: Math.round(t.fatG),
  };
}
