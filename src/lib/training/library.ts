import type { Exercise } from "@/lib/storage/types";

/**
 * Built-in exercise library. Ids start with "lib:" and are stable, so logged sets keep pointing
 * at them. User-created exercises live in the `exercises` table and are merged in.
 */
type Def = [
  slug: string,
  name: string,
  primary: string,
  secondary: string[],
  equipment: string,
];

const DEFS: Def[] = [
  [
    "back-squat",
    "Back squat",
    "quads",
    ["glutes", "hamstrings", "core"],
    "barbell",
  ],
  ["front-squat", "Front squat", "quads", ["glutes", "core"], "barbell"],
  ["goblet-squat", "Goblet squat", "quads", ["glutes"], "dumbbell"],
  ["leg-press", "Leg press", "quads", ["glutes"], "machine"],
  [
    "bulgarian-split-squat",
    "Bulgarian split squat",
    "quads",
    ["glutes"],
    "dumbbell",
  ],
  ["lunge", "Walking lunge", "quads", ["glutes"], "dumbbell"],
  ["leg-extension", "Leg extension", "quads", [], "machine"],
  ["deadlift", "Deadlift", "hamstrings", ["glutes", "back", "core"], "barbell"],
  [
    "romanian-deadlift",
    "Romanian deadlift",
    "hamstrings",
    ["glutes", "back"],
    "barbell",
  ],
  ["leg-curl", "Leg curl", "hamstrings", [], "machine"],
  ["hip-thrust", "Hip thrust", "glutes", ["hamstrings"], "barbell"],
  ["calf-raise", "Standing calf raise", "calves", [], "machine"],
  ["bench-press", "Bench press", "chest", ["triceps", "shoulders"], "barbell"],
  [
    "incline-bench-press",
    "Incline bench press",
    "chest",
    ["triceps", "shoulders"],
    "barbell",
  ],
  [
    "dumbbell-bench-press",
    "Dumbbell bench press",
    "chest",
    ["triceps", "shoulders"],
    "dumbbell",
  ],
  [
    "incline-dumbbell-press",
    "Incline dumbbell press",
    "chest",
    ["triceps", "shoulders"],
    "dumbbell",
  ],
  ["chest-fly", "Cable chest fly", "chest", ["shoulders"], "cable"],
  [
    "push-up",
    "Push-up",
    "chest",
    ["triceps", "shoulders", "core"],
    "bodyweight",
  ],
  ["dip", "Dip", "chest", ["triceps", "shoulders"], "bodyweight"],
  [
    "overhead-press",
    "Overhead press",
    "shoulders",
    ["triceps", "core"],
    "barbell",
  ],
  [
    "dumbbell-shoulder-press",
    "Dumbbell shoulder press",
    "shoulders",
    ["triceps"],
    "dumbbell",
  ],
  ["lateral-raise", "Lateral raise", "shoulders", [], "dumbbell"],
  ["face-pull", "Face pull", "shoulders", ["back"], "cable"],
  ["pull-up", "Pull-up", "back", ["biceps"], "bodyweight"],
  ["chin-up", "Chin-up", "back", ["biceps"], "bodyweight"],
  ["lat-pulldown", "Lat pulldown", "back", ["biceps"], "cable"],
  ["barbell-row", "Barbell row", "back", ["biceps", "core"], "barbell"],
  ["dumbbell-row", "One-arm dumbbell row", "back", ["biceps"], "dumbbell"],
  ["seated-cable-row", "Seated cable row", "back", ["biceps"], "cable"],
  ["barbell-curl", "Barbell curl", "biceps", [], "barbell"],
  ["dumbbell-curl", "Dumbbell curl", "biceps", [], "dumbbell"],
  ["hammer-curl", "Hammer curl", "biceps", ["forearms"], "dumbbell"],
  ["triceps-pushdown", "Triceps pushdown", "triceps", [], "cable"],
  ["skull-crusher", "Skull crusher", "triceps", [], "barbell"],
  [
    "overhead-triceps-extension",
    "Overhead triceps extension",
    "triceps",
    [],
    "dumbbell",
  ],
  ["plank", "Plank (reps = seconds)", "core", [], "bodyweight"],
  ["hanging-leg-raise", "Hanging leg raise", "core", [], "bodyweight"],
  ["cable-crunch", "Cable crunch", "core", [], "cable"],
];

export const LIBRARY: Exercise[] = DEFS.map(
  ([slug, name, primaryMuscle, secondaryMuscles, equipment]) => ({
    id: `lib:${slug}`,
    name,
    primaryMuscle,
    secondaryMuscles,
    equipment,
    instructions: null,
    createdAt: "2026-01-01T00:00:00.000Z",
  }),
);

export const MUSCLE_ORDER = [
  "chest",
  "back",
  "shoulders",
  "quads",
  "hamstrings",
  "glutes",
  "calves",
  "biceps",
  "triceps",
  "core",
];
