import "server-only";
import { getStore } from "@/lib/storage";
import type { ChatMessage } from "@/lib/storage/types";
import {
  completeJson,
  completeText,
  DEFAULT_TEXT_MODEL,
  isAiConfigured,
  type ChatMessage as AiMessage,
} from "@/lib/ai/openrouter";
import { addDays, ageOn, todayISO, weekStart } from "@/lib/dates";
import { getWeights } from "@/lib/data/body";
import { getCheckIns } from "@/lib/data/checkin";
import { getFoodLogsBetween } from "@/lib/data/food";
import { getPantry } from "@/lib/data/pantry";
import { getActiveGoal, getProfile } from "@/lib/data/profile";
import {
  getActiveEnrollment,
  getExerciseMap,
  getSetsBetween,
} from "@/lib/data/training";
import { sum } from "@/lib/nutrition/totals";
import { getProgram, programPosition } from "@/lib/training/programs";
import { e1rm } from "@/lib/training/stats";
import { weeklyAverages } from "@/lib/trend";
import { newId, nowISO } from "@/lib/server-action";
import { clip, relevantHistory, splitHistory, SUMMARY_BATCH } from "./memory";

const MEMORY_ID = "memory";
const model = () => process.env.OPENROUTER_MODEL || DEFAULT_TEXT_MODEL;

export async function getChatHistory(): Promise<ChatMessage[]> {
  return (await getStore().list("chatMessages")).sort((a, b) =>
    a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0,
  );
}

export async function getCoachMemory() {
  return getStore().get("coachMemory", MEMORY_ID);
}

const r = Math.round;

/** A compact, factual picture of the user's logs for the coach to answer from. */
export async function buildSnapshot(today = todayISO()): Promise<string> {
  const from14 = addDays(today, -13);
  const [
    profile,
    goal,
    weights,
    logs,
    sessions,
    exMap,
    enrollment,
    pantry,
    checkIns,
    habits,
  ] = await Promise.all([
    getProfile(),
    getActiveGoal(today),
    getWeights(),
    getFoodLogsBetween(from14, today),
    getSetsBetween(`${addDays(today, -27)}T00:00:00`, `${today}T23:59:59`),
    getExerciseMap(),
    getActiveEnrollment(),
    getPantry(),
    getCheckIns(),
    getStore().list("habitLogs"),
  ]);
  const lines: string[] = [`Today is ${today}.`];

  if (profile)
    lines.push(
      `Profile: ${profile.sex ?? "sex not set"}, ${profile.birthDate ? `${ageOn(profile.birthDate, today)} years` : "age not set"}, ${profile.heightCm ?? "?"} cm, activity ${profile.activityLevel ?? "?"}.`,
    );
  if (goal)
    lines.push(
      `Goal: ${goal.type}${goal.rateKgPerWeek ? ` ${goal.rateKgPerWeek} kg/week` : ""}${goal.targetWeightKg ? ` towards ${goal.targetWeightKg} kg` : ""}. Daily targets: ${goal.kcalTarget} kcal, ${goal.proteinG} g protein, ${goal.carbsG} g carbs, ${goal.fatG} g fat.`,
    );
  else lines.push("No goal or calorie targets set yet.");

  const weekly = weeklyAverages(
    weights.map((w) => ({ day: w.measuredOn, value: w.weightKg! })),
    weekStart,
  ).slice(-6);
  if (weekly.length)
    lines.push(
      `Weekly average weight (oldest first): ${weekly.map((w) => `${w.week} ${w.avg.toFixed(1)} kg (${w.count} weigh-ins)`).join("; ")}. Latest weigh-in: ${weights.at(-1)?.weightKg} kg on ${weights.at(-1)?.measuredOn}.`,
    );
  else lines.push("No weigh-ins logged.");

  const byDay = new Map<string, typeof logs>();
  for (const l of logs)
    byDay.set(l.loggedOn, [...(byDay.get(l.loggedOn) ?? []), l]);
  if (byDay.size) {
    const days = [...byDay.entries()].sort(([a], [b]) => (a < b ? -1 : 1));
    lines.push(
      `Food, last 14 days (days with logs): ${days
        .map(([d, ls]) => {
          const t = sum(ls);
          return `${d} ${r(t.kcal)} kcal/${r(t.proteinG)} g P`;
        })
        .join("; ")}.`,
    );
    const todays = byDay.get(today);
    if (todays)
      lines.push(
        `Eaten today: ${todays.map((l) => `${l.foodName} (${l.grams} g, ${r(l.kcal)} kcal)`).join(", ")}.`,
      );
  } else lines.push("No food logged in the last 14 days.");

  const done = sessions.filter((s) => s.sets.length > 0);
  if (done.length) {
    lines.push(
      `Workouts, last 4 weeks: ${done
        .map(({ workout, sets }) => {
          // Best working set per exercise (by estimated 1RM, or reps for bodyweight).
          const best = new Map<string, { score: number; label: string }>();
          for (const s of sets.filter((s) => !s.isWarmup)) {
            const name = exMap.get(s.exerciseId)?.name ?? "?";
            const score = s.weightKg ? e1rm(s.weightKg, s.reps) : s.reps;
            const label = s.weightKg
              ? `${s.weightKg}×${s.reps}`
              : `${s.reps} reps`;
            if (score > (best.get(name)?.score ?? -1))
              best.set(name, { score, label });
          }
          return `${workout.startedAt.slice(0, 10)}: ${[...best].map(([n, b]) => `${n} ${b.label}`).join(", ")}`;
        })
        .join(" | ")}.`,
    );
  } else lines.push("No workouts logged in the last 4 weeks.");

  const program = enrollment ? getProgram(enrollment.programId) : undefined;
  if (program && enrollment) {
    const pos = programPosition(program, enrollment.completedSessions);
    lines.push(
      `Program: ${program.name}, week ${pos.week} of ${pos.totalWeeks}${pos.deloadWeek ? " (deload week)" : ""}.`,
    );
  }

  const recentHabits = habits
    .filter((h) => h.loggedOn >= addDays(today, -6))
    .sort((a, b) => (a.loggedOn < b.loggedOn ? -1 : 1));
  if (recentHabits.length)
    lines.push(
      `Habits, last 7 days: ${recentHabits
        .map(
          (h) =>
            `${h.loggedOn} sleep ${h.sleepH ?? "?"} h, steps ${h.steps ?? "?"}, water ${h.waterMl ?? 0} ml, mood ${h.mood ?? "?"}/5`,
        )
        .join("; ")}.`,
    );

  if (pantry.length)
    lines.push(
      `Pantry: ${pantry.map((p) => `${p.name}${p.grams ? ` ${p.grams} g` : ""}${p.expiresOn ? ` (expires ${p.expiresOn})` : ""}`).join(", ")}.`,
    );
  if (checkIns[0]) lines.push(`Latest weekly check-in: ${checkIns[0].note}`);
  return lines.join("\n");
}

const SYSTEM = `You are Shreddy's personal coach for nutrition, training and healthy habits.
- Answer from the user's own data below; quote their numbers. If data is missing, say what to log.
- You remember every earlier conversation: use the long-term memory and the earlier messages provided. Never claim you can't remember past chats; if something isn't in what you were given, say you don't have it noted.
- Be practical, specific and brief (under 200 words unless asked for more). Metric units.
- You are not a doctor: for pain, injury, illness, eating disorders or medication, give general guidance and recommend a professional.`;

/** The messages sent to the model for a new question. Exported for tests of the prompt shape. */
export function buildPrompt(opts: {
  snapshot: string;
  memory: string | null;
  related: ChatMessage[];
  recent: ChatMessage[];
}): AiMessage[] {
  const parts = [SYSTEM, `\n## The user's data\n${opts.snapshot}`];
  if (opts.memory)
    parts.push(`\n## Long-term memory of all earlier chats\n${opts.memory}`);
  if (opts.related.length)
    parts.push(
      `\n## Earlier messages related to the question\n${opts.related
        .map(
          (m) =>
            `[${m.createdAt.slice(0, 10)}] ${m.role}: ${clip(m.content, 600)}`,
        )
        .join("\n")}`,
    );
  return [
    { role: "system", content: parts.join("\n") },
    ...opts.recent.map((m) => ({ role: m.role, content: m.content })),
  ];
}

/** Saves the question, answers it with full memory, saves the answer. */
export async function askCoach(text: string): Promise<{
  user: ChatMessage;
  reply: ChatMessage;
}> {
  const store = getStore();
  const history = await getChatHistory();
  const user = await store.put("chatMessages", {
    id: newId(),
    role: "user",
    content: text,
    createdAt: nowISO(),
  });
  const memory = await getCoachMemory();
  const { recent, older } = splitHistory(
    [...history, user],
    memory?.summarizedThrough ?? null,
  );

  let content: string;
  if (isAiConfigured()) {
    try {
      content = await completeText({
        model: model(),
        messages: buildPrompt({
          snapshot: await buildSnapshot(),
          memory: memory?.summary ?? null,
          related: relevantHistory(text, older),
          recent,
        }),
      });
    } catch (e) {
      content = `Sorry, I couldn't reach the AI just now (${e instanceof Error ? e.message : "error"}). Your message is saved; ask again in a moment.`;
    }
  } else {
    content =
      "The AI coach needs an OpenRouter key (OPENROUTER_API_KEY in your settings file). Your message is saved, so I'll still have it once AI is on. Here's what I can see in your logs right now:\n\n" +
      (await buildSnapshot());
  }
  const reply = await store.put("chatMessages", {
    id: newId(),
    role: "assistant",
    content,
    // Keep reply timestamps strictly after the question.
    createdAt: new Date(
      Math.max(Date.now(), Date.parse(user.createdAt) + 1),
    ).toISOString(),
  });
  return { user, reply };
}

const SUMMARY_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["summary"],
  properties: { summary: { type: "string" } },
} as const;

/**
 * Folds messages that left the recent window into the long-term memory. Safe to run any time:
 * it only does work once SUMMARY_BATCH messages are waiting, and resumes where it stopped.
 */
export async function updateCoachMemory(force = false): Promise<boolean> {
  if (!isAiConfigured()) return false;
  const [history, memory] = await Promise.all([
    getChatHistory(),
    getCoachMemory(),
  ]);
  const { unsummarized } = splitHistory(
    history,
    memory?.summarizedThrough ?? null,
  );
  if (
    unsummarized.length === 0 ||
    (!force && unsummarized.length < SUMMARY_BATCH)
  )
    return false;
  const out = await completeJson<{ summary: string }>({
    model: model(),
    schemaName: "coach_memory",
    schema: SUMMARY_SCHEMA as unknown as Record<string, unknown>,
    maxTokens: 1500,
    messages: [
      {
        role: "system",
        content:
          "You maintain a coach's long-term memory of a client. Merge the new conversation into the existing memory. Keep durable facts (goals, injuries, preferences, allergies, schedule, equipment, what worked or didn't, commitments, questions they asked and the advice given) with dates. Drop small talk. Write compact bullet points, at most 500 words. Never drop an injury, allergy or preference unless the client said it changed.",
      },
      {
        role: "user",
        content: `Existing memory:\n${memory?.summary || "(empty)"}\n\nNew conversation:\n${unsummarized
          .map(
            (m) =>
              `[${m.createdAt.slice(0, 10)}] ${m.role}: ${clip(m.content, 2000)}`,
          )
          .join("\n")}`,
      },
    ],
  });
  if (!out.summary) return false;
  await getStore().put("coachMemory", {
    id: MEMORY_ID,
    summary: out.summary,
    summarizedThrough: unsummarized.at(-1)!.createdAt,
    updatedAt: nowISO(),
  });
  return true;
}
