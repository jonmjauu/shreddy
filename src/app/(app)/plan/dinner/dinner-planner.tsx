"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { localDay } from "@/lib/offline/queue";
import {
  planDinner,
  ROLE_LABEL,
  type DinnerFood,
  type DinnerRole,
} from "@/lib/plan/dinner";
import type { DinnerSuggestion } from "@/lib/services/dinner";
import { cn } from "@/lib/utils";
import { logDinnerAction, suggestDinnerAction } from "./actions";

const ROLES: DinnerRole[] = ["protein", "starch", "veg", "sauce"];

/**
 * Type a main ("300 g entrecôte"), get sides that go with it, and every portion sized so the
 * plate fits what's left today. Toggling sides re-plans instantly in the browser.
 */
export function DinnerPlanner() {
  const [text, setText] = useState("");
  const [reserve, setReserve] = useState("0");
  const [s, setS] = useState<DinnerSuggestion | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [useAll, setUseAll] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [logged, setLogged] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLogged(null);
    start(async () => {
      const r = await suggestDinnerAction(text, Number(reserve), localDay());
      if (r.error || !r.data) {
        setError(r.error ?? "Something went wrong");
        return;
      }
      setS(r.data);
      setSelected(r.data.selected);
      setUseAll(true);
    });
  }

  const sides: DinnerFood[] = s
    ? s.options.filter((o) => selected.includes(o.name))
    : [];
  const plan = s
    ? planDinner({
        main: s.main,
        mainGrams: useAll ? s.mainGrams : null,
        sides,
        target: s.target,
      })
    : null;

  function toggle(o: DinnerFood) {
    setLogged(null);
    setSelected((cur) =>
      cur.includes(o.name) ? cur.filter((n) => n !== o.name) : [...cur, o.name],
    );
  }

  function logIt() {
    if (!plan) return;
    start(async () => {
      const r = await logDinnerAction(
        plan.parts.map((p) => ({ food: p, grams: p.grams })),
        localDay(),
      );
      if (r.error) setError(r.error);
      else setLogged(`Logged ${r.logged} items as dinner.`);
    });
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardTitle>What&apos;s for dinner?</CardTitle>
        <p className="mt-1 text-sm text-muted-foreground">
          Type the main, with grams if you know them. Shreddy suggests sides and
          sizes everything to fit what&apos;s left of today.
        </p>
        <form onSubmit={submit} className="mt-3 flex flex-wrap items-end gap-2">
          <div className="min-w-56 flex-1 space-y-1.5">
            <label htmlFor="main" className="block text-sm font-medium">
              Main
            </label>
            <Input
              id="main"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="e.g. 300 g entrecôte"
              required
              autoFocus
            />
          </div>
          <div className="w-48 space-y-1.5">
            <label htmlFor="reserve" className="block text-sm font-medium">
              Keep back for later
            </label>
            <Select
              id="reserve"
              value={reserve}
              onChange={(e) => setReserve(e.target.value)}
            >
              <option value="0">Nothing</option>
              <option value="150">150 kcal (small snack)</option>
              <option value="300">300 kcal (evening snack)</option>
            </Select>
          </div>
          <Button type="submit" disabled={pending || !text.trim()}>
            {pending && !s ? "Planning…" : "Plan dinner"}
          </Button>
        </form>
        {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
      </Card>

      {s && plan ? (
        <>
          <Card data-testid="dinner-plate">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <CardTitle>Your plate</CardTitle>
              <span className="text-sm text-muted-foreground">
                Target {s.target.kcal} kcal · P {s.target.proteinG} · C{" "}
                {s.target.carbsG} · F {s.target.fatG} g
                {s.personal ? " (what's left today)" : " (typical dinner; set a goal for yours)"}
              </span>
            </div>
            <table className="mt-3 w-full text-sm">
              <thead className="text-left text-muted-foreground">
                <tr>
                  <th className="py-1 font-normal">Food</th>
                  <th className="py-1 text-right font-normal">Amount</th>
                  <th className="py-1 text-right font-normal">kcal</th>
                  <th className="hidden py-1 text-right font-normal sm:table-cell">
                    P / C / F
                  </th>
                </tr>
              </thead>
              <tbody>
                {plan.parts.map((p) => (
                  <tr key={p.name} className="border-t border-border">
                    <td className="py-1.5">{p.name}</td>
                    <td className="py-1.5 text-right font-semibold">{p.grams} g</td>
                    <td className="py-1.5 text-right">{p.macros.kcal}</td>
                    <td className="hidden py-1.5 text-right text-muted-foreground sm:table-cell">
                      {p.macros.proteinG} / {p.macros.carbsG} / {p.macros.fatG}
                    </td>
                  </tr>
                ))}
                <tr className="border-t border-border font-semibold">
                  <td className="py-1.5">Total</td>
                  <td />
                  <td className="py-1.5 text-right">{plan.totals.kcal}</td>
                  <td className="hidden py-1.5 text-right sm:table-cell">
                    {plan.totals.proteinG} / {plan.totals.carbsG} / {plan.totals.fatG}
                  </td>
                </tr>
              </tbody>
            </table>
            {s.mainGrams !== null ? (
              <label className="mt-3 flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={useAll}
                  onChange={(e) => setUseAll(e.target.checked)}
                />
                Use all {s.mainGrams} g of {s.main.name.toLowerCase()} (untick to
                let Shreddy size it)
              </label>
            ) : null}
            {plan.notes.map((n) => (
              <p key={n} className="mt-2 text-sm text-amber-600">
                {n}
              </p>
            ))}
            <div className="mt-3 flex items-center gap-3">
              <Button onClick={logIt} disabled={pending}>
                Log as dinner
              </Button>
              {logged ? <span className="text-sm text-brand">{logged}</span> : null}
            </div>
          </Card>

          <Card>
            <CardTitle>Sides</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              Tap to add or remove; portions update to keep the plate on target.
              {s.source === "ai" ? " Ideas by AI; amounts by Shreddy." : ""}
            </p>
            {s.note ? <p className="mt-1 text-sm text-amber-600">{s.note}</p> : null}
            {ROLES.filter((r) => s.options.some((o) => o.role === r)).map((role) => (
              <div key={role} className="mt-3">
                <div className="text-xs font-medium uppercase text-muted-foreground">
                  {ROLE_LABEL[role]}
                </div>
                <div className="mt-1 flex flex-wrap gap-2">
                  {s.options
                    .filter((o) => o.role === role)
                    .map((o) => {
                      const on = selected.includes(o.name);
                      return (
                        <button
                          key={o.name}
                          type="button"
                          onClick={() => toggle(o)}
                          aria-pressed={on}
                          title={o.reason ?? undefined}
                          className={cn(
                            "rounded-full border px-3 py-1 text-sm",
                            on
                              ? "border-brand bg-brand text-white"
                              : "border-border hover:bg-muted",
                          )}
                        >
                          {o.name}
                          {o.inPantry ? " · have it" : ""}
                        </button>
                      );
                    })}
                </div>
              </div>
            ))}
          </Card>
        </>
      ) : null}
    </div>
  );
}
