import { describe, expect, it } from "vitest";
import type { ChatMessage } from "@/lib/storage/types";
import { RECENT_WINDOW, relevantHistory, splitHistory, terms } from "./memory";

let t = 0;
const msg = (role: "user" | "assistant", content: string): ChatMessage => ({
  id: String(++t),
  role,
  content,
  createdAt: new Date(Date.UTC(2026, 0, 1, 0, t)).toISOString(),
});

describe("terms", () => {
  it("drops short and common words, keeps Norwegian letters", () => {
    expect(terms("My knee hurts when I squat på kjøkkenet")).toEqual([
      "knee",
      "hurts",
      "squat",
      "kjøkkenet",
    ]);
  });
});

describe("relevantHistory", () => {
  const older = [
    msg("user", "My left knee hurts after squats"),
    msg("assistant", "Try box squats and leg press for a few weeks."),
    msg("user", "What should I eat before training?"),
    msg("assistant", "Oats and a banana an hour before works well."),
    msg("user", "I'm lactose intolerant by the way"),
    msg("assistant", "Noted, I'll avoid dairy suggestions."),
  ];
  it("finds the old chat about the same topic, with its answer", () => {
    const hits = relevantHistory("Is my knee okay for squats now?", older);
    expect(hits.map((m) => m.content)).toEqual([
      older[0].content,
      older[1].content,
    ]);
  });
  it("brings back facts mentioned once", () => {
    const hits = relevantHistory("Can I have greek yogurt? lactose?", older);
    expect(hits[0].content).toMatch(/lactose/);
  });
  it("returns nothing for unrelated questions", () => {
    expect(relevantHistory("hello", older)).toEqual([]);
  });
});

describe("splitHistory", () => {
  it("keeps a recent window and finds what still needs summarising", () => {
    const all = Array.from({ length: RECENT_WINDOW + 15 }, (_, i) =>
      msg(i % 2 ? "assistant" : "user", `m${i}`),
    );
    const { recent, older, unsummarized } = splitHistory(all, all[4].createdAt);
    expect(recent).toHaveLength(RECENT_WINDOW);
    expect(older).toHaveLength(15);
    expect(unsummarized).toHaveLength(10);
  });
});
