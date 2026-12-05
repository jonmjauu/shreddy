import { describe, expect, it } from "vitest";
import { parseOffProduct, parseUsdaFood } from "./sources";

describe("parseOffProduct", () => {
  it("normalises an Open Food Facts product", () => {
    expect(
      parseOffProduct({
        code: "3017624010701",
        product_name: "Nutella",
        brands: "Ferrero, Nutella",
        serving_quantity: "15",
        nutriments: {
          "energy-kcal_100g": 539,
          proteins_100g: 6.3,
          carbohydrates_100g: 57.5,
          fat_100g: 30.9,
          fiber_100g: 0,
        },
      }),
    ).toEqual({
      source: "off",
      externalId: "3017624010701",
      name: "Nutella",
      brand: "Ferrero",
      barcode: "3017624010701",
      kcal: 539,
      proteinG: 6.3,
      carbsG: 57.5,
      fatG: 30.9,
      fiberG: 0,
      servingG: 15,
    });
  });

  it("converts kJ when kcal is missing", () => {
    const r = parseOffProduct({
      product_name: "Oats",
      nutriments: {
        "energy-kj_100g": 1560,
        proteins_100g: 13,
        carbohydrates_100g: 60,
        fat_100g: 7,
      },
    });
    expect(r?.kcal).toBe(373);
  });

  it("skips products without full macros", () => {
    expect(
      parseOffProduct({
        product_name: "Mystery",
        nutriments: { "energy-kcal_100g": 100 },
      }),
    ).toBeNull();
  });
});

describe("parseUsdaFood", () => {
  it("normalises an SR Legacy food", () => {
    expect(
      parseUsdaFood({
        fdcId: 173944,
        description: "BANANAS, RAW",
        dataType: "SR Legacy",
        foodNutrients: [
          { nutrientId: 1003, unitName: "G", value: 1.09 },
          { nutrientId: 1004, unitName: "G", value: 0.33 },
          { nutrientId: 1005, unitName: "G", value: 22.84 },
          { nutrientId: 1008, unitName: "KCAL", value: 89 },
          { nutrientId: 1079, unitName: "G", value: 2.6 },
        ],
      }),
    ).toMatchObject({
      source: "usda",
      externalId: "173944",
      name: "Bananas, raw",
      kcal: 89,
      proteinG: 1.1,
      carbsG: 22.8,
      fatG: 0.3,
      fiberG: 2.6,
    });
  });

  it("falls back to Atwater energy for Foundation foods", () => {
    const r = parseUsdaFood({
      fdcId: 1,
      description: "Eggs, whole, raw",
      foodNutrients: [
        { nutrientId: 1003, value: 12.4 },
        { nutrientId: 1004, value: 9.96 },
        { nutrientId: 1005, value: 0.96 },
        { nutrientId: 2048, unitName: "KCAL", value: 148 },
      ],
    });
    expect(r?.kcal).toBe(148);
  });
});
