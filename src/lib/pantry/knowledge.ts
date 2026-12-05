/**
 * Small built-in food knowledge for meal ideas without AI: approximate macros per 100 g
 * (cooked/ready-to-eat where relevant) and what goes well together. Rough by design.
 */

export type Category =
  | "red-meat"
  | "poultry"
  | "fish"
  | "eggs"
  | "dairy"
  | "legumes"
  | "grains"
  | "potato"
  | "veg"
  | "fruit"
  | "fat"
  | "sauce";

export type KnownFood = {
  key: string;
  name: string;
  /** Lower-case words that identify it in free text (any language the user is likely to type). */
  match: string[];
  category: Category;
  per100: { kcal: number; proteinG: number; carbsG: number; fatG: number };
  /** Typical portion in grams. */
  portion: number;
};

export const FOODS: KnownFood[] = [
  {
    key: "steak",
    name: "Beef steak",
    match: [
      "entrecote",
      "entrecôte",
      "ribeye",
      "rib-eye",
      "steak",
      "sirloin",
      "biff",
      "indrefilet",
      "ytrefilet",
      "tenderloin",
      "beef",
    ],
    category: "red-meat",
    per100: { kcal: 250, proteinG: 26, carbsG: 0, fatG: 16 },
    portion: 200,
  },
  {
    key: "mince",
    name: "Beef mince",
    match: ["mince", "ground beef", "kjøttdeig", "kjottdeig"],
    category: "red-meat",
    per100: { kcal: 220, proteinG: 20, carbsG: 0, fatG: 15 },
    portion: 150,
  },
  {
    key: "pork",
    name: "Pork",
    match: ["pork", "svin", "ribbe", "pork chop", "bacon"],
    category: "red-meat",
    per100: { kcal: 240, proteinG: 25, carbsG: 0, fatG: 15 },
    portion: 180,
  },
  {
    key: "lamb",
    name: "Lamb",
    match: ["lamb", "lam"],
    category: "red-meat",
    per100: { kcal: 260, proteinG: 25, carbsG: 0, fatG: 17 },
    portion: 180,
  },
  {
    key: "chicken",
    name: "Chicken breast",
    match: ["chicken", "kylling", "turkey", "kalkun"],
    category: "poultry",
    per100: { kcal: 165, proteinG: 31, carbsG: 0, fatG: 3.6 },
    portion: 180,
  },
  {
    key: "salmon",
    name: "Salmon",
    match: ["salmon", "laks", "trout", "ørret", "orret"],
    category: "fish",
    per100: { kcal: 208, proteinG: 20, carbsG: 0, fatG: 13 },
    portion: 150,
  },
  {
    key: "cod",
    name: "Cod",
    match: ["cod", "torsk", "white fish", "hyse", "haddock", "sei"],
    category: "fish",
    per100: { kcal: 105, proteinG: 23, carbsG: 0, fatG: 0.9 },
    portion: 200,
  },
  {
    key: "tuna",
    name: "Tuna",
    match: ["tuna", "tunfisk"],
    category: "fish",
    per100: { kcal: 116, proteinG: 26, carbsG: 0, fatG: 1 },
    portion: 120,
  },
  {
    key: "shrimp",
    name: "Shrimp",
    match: ["shrimp", "prawn", "reker", "scampi"],
    category: "fish",
    per100: { kcal: 99, proteinG: 24, carbsG: 0.2, fatG: 0.3 },
    portion: 150,
  },
  {
    key: "eggs",
    name: "Eggs",
    match: ["egg", "eggs", "egg whites"],
    category: "eggs",
    per100: { kcal: 143, proteinG: 12.6, carbsG: 0.7, fatG: 9.5 },
    portion: 120,
  },
  {
    key: "greek-yogurt",
    name: "Greek yogurt",
    match: ["greek yogurt", "skyr", "yoghurt", "yogurt", "kesam"],
    category: "dairy",
    per100: { kcal: 73, proteinG: 10, carbsG: 4, fatG: 2 },
    portion: 200,
  },
  {
    key: "cottage",
    name: "Cottage cheese",
    match: ["cottage", "cottage cheese"],
    category: "dairy",
    per100: { kcal: 98, proteinG: 11, carbsG: 3.4, fatG: 4.3 },
    portion: 200,
  },
  {
    key: "cheese",
    name: "Cheese",
    match: ["cheese", "ost", "parmesan", "feta", "mozzarella"],
    category: "dairy",
    per100: { kcal: 380, proteinG: 25, carbsG: 1, fatG: 30 },
    portion: 30,
  },
  {
    key: "beans",
    name: "Beans",
    match: [
      "beans",
      "bønner",
      "bonner",
      "chickpea",
      "kikerter",
      "lentil",
      "linser",
    ],
    category: "legumes",
    per100: { kcal: 120, proteinG: 8, carbsG: 20, fatG: 0.5 },
    portion: 150,
  },
  {
    key: "tofu",
    name: "Tofu",
    match: ["tofu"],
    category: "legumes",
    per100: { kcal: 144, proteinG: 15.6, carbsG: 2.3, fatG: 8.7 },
    portion: 150,
  },
  {
    key: "rice",
    name: "Rice (cooked)",
    match: ["rice", "ris"],
    category: "grains",
    per100: { kcal: 130, proteinG: 2.7, carbsG: 28, fatG: 0.3 },
    portion: 180,
  },
  {
    key: "pasta",
    name: "Pasta (cooked)",
    match: ["pasta", "spaghetti", "penne", "noodles", "nudler"],
    category: "grains",
    per100: { kcal: 158, proteinG: 5.8, carbsG: 31, fatG: 0.9 },
    portion: 200,
  },
  {
    key: "oats",
    name: "Oats",
    match: ["oats", "havre", "havregryn", "porridge", "grøt"],
    category: "grains",
    per100: { kcal: 379, proteinG: 13, carbsG: 68, fatG: 6.5 },
    portion: 60,
  },
  {
    key: "bread",
    name: "Wholegrain bread",
    match: ["bread", "brød", "brod", "toast", "wrap", "tortilla"],
    category: "grains",
    per100: { kcal: 250, proteinG: 10, carbsG: 43, fatG: 3.5 },
    portion: 80,
  },
  {
    key: "potato",
    name: "Potatoes (boiled)",
    match: ["potato", "potet", "poteter"],
    category: "potato",
    per100: { kcal: 87, proteinG: 1.9, carbsG: 20, fatG: 0.1 },
    portion: 250,
  },
  {
    key: "sweet-potato",
    name: "Sweet potato (baked)",
    match: ["sweet potato", "søtpotet", "sotpotet"],
    category: "potato",
    per100: { kcal: 90, proteinG: 2, carbsG: 21, fatG: 0.2 },
    portion: 250,
  },
  {
    key: "broccoli",
    name: "Broccoli",
    match: ["broccoli", "brokkoli"],
    category: "veg",
    per100: { kcal: 35, proteinG: 2.4, carbsG: 7, fatG: 0.4 },
    portion: 150,
  },
  {
    key: "asparagus",
    name: "Asparagus",
    match: ["asparagus", "asparges"],
    category: "veg",
    per100: { kcal: 22, proteinG: 2.4, carbsG: 4, fatG: 0.2 },
    portion: 150,
  },
  {
    key: "mushrooms",
    name: "Mushrooms",
    match: ["mushroom", "sopp", "champignon"],
    category: "veg",
    per100: { kcal: 28, proteinG: 2.2, carbsG: 5, fatG: 0.5 },
    portion: 100,
  },
  {
    key: "salad",
    name: "Green salad",
    match: [
      "salad",
      "salat",
      "lettuce",
      "spinach",
      "spinat",
      "rocket",
      "ruccola",
    ],
    category: "veg",
    per100: { kcal: 17, proteinG: 1.4, carbsG: 3, fatG: 0.2 },
    portion: 100,
  },
  {
    key: "peppers",
    name: "Bell peppers",
    match: ["pepper", "paprika"],
    category: "veg",
    per100: { kcal: 31, proteinG: 1, carbsG: 6, fatG: 0.3 },
    portion: 150,
  },
  {
    key: "tomato",
    name: "Tomatoes",
    match: ["tomato", "tomat"],
    category: "veg",
    per100: { kcal: 18, proteinG: 0.9, carbsG: 3.9, fatG: 0.2 },
    portion: 150,
  },
  {
    key: "berries",
    name: "Berries",
    match: ["berries", "bær", "blueberr", "strawberr", "raspberr"],
    category: "fruit",
    per100: { kcal: 50, proteinG: 0.8, carbsG: 12, fatG: 0.3 },
    portion: 100,
  },
  {
    key: "banana",
    name: "Banana",
    match: ["banana", "banan"],
    category: "fruit",
    per100: { kcal: 89, proteinG: 1.1, carbsG: 23, fatG: 0.3 },
    portion: 120,
  },
  {
    key: "avocado",
    name: "Avocado",
    match: ["avocado"],
    category: "fat",
    per100: { kcal: 160, proteinG: 2, carbsG: 9, fatG: 15 },
    portion: 70,
  },
  {
    key: "olive-oil",
    name: "Olive oil",
    match: ["olive oil", "olivenolje", "oil"],
    category: "fat",
    per100: { kcal: 884, proteinG: 0, carbsG: 0, fatG: 100 },
    portion: 10,
  },
  {
    key: "butter",
    name: "Butter",
    match: ["butter", "smør", "smor"],
    category: "fat",
    per100: { kcal: 717, proteinG: 0.9, carbsG: 0.1, fatG: 81 },
    portion: 10,
  },
  {
    key: "peppercorn-sauce",
    name: "Peppercorn sauce",
    match: ["peppercorn", "pepper sauce", "pepperkrem"],
    category: "sauce",
    per100: { kcal: 150, proteinG: 2, carbsG: 6, fatG: 13 },
    portion: 50,
  },
  {
    key: "chimichurri",
    name: "Chimichurri",
    match: ["chimichurri"],
    category: "sauce",
    per100: { kcal: 300, proteinG: 1, carbsG: 3, fatG: 32 },
    portion: 20,
  },
  {
    key: "pesto",
    name: "Pesto",
    match: ["pesto"],
    category: "sauce",
    per100: { kcal: 450, proteinG: 5, carbsG: 6, fatG: 45 },
    portion: 20,
  },
];

/** Classic companions for each category, best first (keys from FOODS). */
export const PAIRINGS: Record<Category, string[]> = {
  "red-meat": [
    "potato",
    "asparagus",
    "mushrooms",
    "peppercorn-sauce",
    "salad",
    "chimichurri",
    "sweet-potato",
    "broccoli",
  ],
  poultry: [
    "rice",
    "broccoli",
    "peppers",
    "sweet-potato",
    "salad",
    "pesto",
    "pasta",
  ],
  fish: ["potato", "asparagus", "rice", "salad", "broccoli", "tomato"],
  eggs: ["bread", "avocado", "tomato", "mushrooms", "salad", "cheese"],
  dairy: ["berries", "oats", "banana"],
  legumes: ["rice", "peppers", "tomato", "salad", "avocado"],
  grains: ["chicken", "eggs", "tomato", "broccoli", "salmon"],
  potato: ["steak", "salmon", "cod", "eggs", "broccoli"],
  veg: ["chicken", "eggs", "salmon", "olive-oil", "rice"],
  fruit: ["greek-yogurt", "oats", "cottage"],
  fat: ["salad", "eggs", "bread"],
  sauce: ["steak", "chicken", "pasta"],
};

const norm = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");

/** Best guess of what a free-text pantry item is ("300 g entrecôte" → steak). */
export function identify(text: string): KnownFood | null {
  const t = norm(text);
  let best: { food: KnownFood; len: number } | null = null;
  for (const food of FOODS) {
    for (const m of food.match) {
      const mm = norm(m);
      if (t.includes(mm) && (!best || mm.length > best.len))
        best = { food, len: mm.length };
    }
  }
  return best?.food ?? null;
}

export const byKey = (key: string) => FOODS.find((f) => f.key === key);
