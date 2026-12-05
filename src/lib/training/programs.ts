/**
 * Built-in guided programs. Enrolling creates one routine per program day; workouts started
 * from those routines advance the program. Progression comes from ./progression.ts, and every
 * `deloadEvery`-th week is a lighter deload week.
 */

type Item = [slug: string, sets: number, reps: number];

export type ProgramDay = { name: string; items: Item[] };

export type Program = {
  id: string;
  name: string;
  level: "beginner" | "intermediate";
  daysPerWeek: number;
  weeks: number;
  deloadEvery: number;
  summary: string;
  days: ProgramDay[];
};

export const PROGRAMS: Program[] = [
  {
    id: "full-body-3",
    name: "Beginner full body",
    level: "beginner",
    daysPerWeek: 3,
    weeks: 8,
    deloadEvery: 5,
    summary:
      "Three full-body sessions a week alternating A and B. Simple, fast progress for newer lifters.",
    days: [
      {
        name: "Full body A",
        items: [
          ["back-squat", 3, 8],
          ["bench-press", 3, 8],
          ["barbell-row", 3, 8],
          ["plank", 3, 30],
        ],
      },
      {
        name: "Full body B",
        items: [
          ["romanian-deadlift", 3, 8],
          ["overhead-press", 3, 8],
          ["lat-pulldown", 3, 10],
          ["lunge", 2, 10],
        ],
      },
    ],
  },
  {
    id: "ppl-6",
    name: "Push / pull / legs",
    level: "intermediate",
    daysPerWeek: 6,
    weeks: 8,
    deloadEvery: 5,
    summary:
      "Each muscle twice a week over six sessions. Run it 3 days a week for a lighter version.",
    days: [
      {
        name: "Push",
        items: [
          ["bench-press", 4, 6],
          ["overhead-press", 3, 8],
          ["incline-dumbbell-press", 3, 10],
          ["lateral-raise", 3, 12],
          ["triceps-pushdown", 3, 12],
        ],
      },
      {
        name: "Pull",
        items: [
          ["deadlift", 3, 5],
          ["pull-up", 3, 8],
          ["seated-cable-row", 3, 10],
          ["face-pull", 3, 15],
          ["dumbbell-curl", 3, 12],
        ],
      },
      {
        name: "Legs",
        items: [
          ["back-squat", 4, 6],
          ["romanian-deadlift", 3, 8],
          ["leg-press", 3, 10],
          ["leg-curl", 3, 12],
          ["calf-raise", 3, 12],
        ],
      },
    ],
  },
  {
    id: "five-by-five",
    name: "5×5 strength",
    level: "beginner",
    daysPerWeek: 3,
    weeks: 12,
    deloadEvery: 6,
    summary:
      "Heavy compound lifts, five sets of five. Add weight every session while you can.",
    days: [
      {
        name: "5×5 A",
        items: [
          ["back-squat", 5, 5],
          ["bench-press", 5, 5],
          ["barbell-row", 5, 5],
        ],
      },
      {
        name: "5×5 B",
        items: [
          ["back-squat", 5, 5],
          ["overhead-press", 5, 5],
          ["deadlift", 1, 5],
        ],
      },
    ],
  },
  {
    id: "upper-lower-4",
    name: "Upper / lower",
    level: "intermediate",
    daysPerWeek: 4,
    weeks: 8,
    deloadEvery: 5,
    summary:
      "Four sessions a week, two upper and two lower, mixing heavy and moderate reps.",
    days: [
      {
        name: "Upper heavy",
        items: [
          ["bench-press", 4, 5],
          ["barbell-row", 4, 6],
          ["overhead-press", 3, 8],
          ["chin-up", 3, 8],
        ],
      },
      {
        name: "Lower heavy",
        items: [
          ["back-squat", 4, 5],
          ["romanian-deadlift", 3, 8],
          ["leg-curl", 3, 10],
          ["calf-raise", 3, 12],
        ],
      },
      {
        name: "Upper volume",
        items: [
          ["incline-dumbbell-press", 3, 10],
          ["lat-pulldown", 3, 10],
          ["dumbbell-shoulder-press", 3, 10],
          ["dumbbell-row", 3, 12],
          ["hammer-curl", 3, 12],
        ],
      },
      {
        name: "Lower volume",
        items: [
          ["front-squat", 3, 8],
          ["hip-thrust", 3, 10],
          ["bulgarian-split-squat", 3, 10],
          ["hanging-leg-raise", 3, 12],
        ],
      },
    ],
  },
];

export const getProgram = (id: string) => PROGRAMS.find((p) => p.id === id);

export type ProgramPosition = {
  week: number;
  totalWeeks: number;
  deloadWeek: boolean;
  finished: boolean;
};

/** Week number (1-based) and deload flag after `completedSessions` program sessions. */
export function programPosition(
  p: Program,
  completedSessions: number,
): ProgramPosition {
  const week = Math.floor(completedSessions / p.daysPerWeek) + 1;
  return {
    week: Math.min(week, p.weeks),
    totalWeeks: p.weeks,
    deloadWeek: week % p.deloadEvery === 0,
    finished: week > p.weeks,
  };
}
