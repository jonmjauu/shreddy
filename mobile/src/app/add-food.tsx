import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Button, Card, Chip, Field, Row, Screen, T } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { useClient } from '@/lib/auth';
import { localDay, round } from '@/lib/day';
import { enqueue } from '@/lib/queue';
import { MEALS, type FoodHit, type Meal } from '@/lib/types';

/** A sensible default meal for the time of day. */
function mealNow(h = new Date().getHours()): Meal {
  if (h < 10) return 'breakfast';
  if (h < 15) return 'lunch';
  if (h >= 17 && h < 22) return 'dinner';
  return 'snack';
}

function parseHit(raw: string | undefined): FoodHit | null {
  try {
    return raw ? (JSON.parse(raw) as FoodHit) : null;
  } catch {
    return null;
  }
}

export default function AddFoodScreen() {
  const client = useClient();
  const params = useLocalSearchParams<{ hit?: string; grams?: string }>();
  const hit = parseHit(params.hit);
  const [grams, setGrams] = useState(params.grams || '100');
  const [meal, setMeal] = useState<Meal>(mealNow());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!hit) {
    return (
      <Screen>
        <T tone="danger">That food couldn&apos;t be opened.</T>
      </Screen>
    );
  }
  const g = Number(grams.replace(',', '.'));
  const valid = g >= 1 && g <= 5000;
  const f = valid ? g / 100 : 0;
  const macros = {
    kcal: round(hit.kcal * f),
    proteinG: round(hit.proteinG * f, 1),
    carbsG: round(hit.carbsG * f, 1),
    fatG: round(hit.fatG * f, 1),
  };

  async function save() {
    setBusy(true);
    setError(null);
    const day = localDay();
    try {
      await client.logFood(
        hit!.localId
          ? { foodId: hit!.localId, grams: g, meal, day }
          : { food: hit!, grams: g, meal, day },
      );
      router.back();
    } catch (e) {
      if (e instanceof ApiError && e.offline) {
        // No signal: keep the entry on the phone; it syncs later with the nutrition snapshot.
        await enqueue({ kind: 'food', day, meal, name: hit!.name.slice(0, 255), grams: g, ...macros });
        router.back();
      } else {
        setError(e instanceof Error ? e.message : 'Could not save');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <T size={20} bold>
        {hit.name}
      </T>
      {hit.brand ? <T tone="muted">{hit.brand}</T> : null}
      <Card>
        <Row style={{ alignItems: 'flex-end' }}>
          <Field
            label="Amount (g)"
            value={grams}
            onChangeText={setGrams}
            keyboardType="decimal-pad"
            selectTextOnFocus
          />
          {hit.servingG ? (
            <Button
              small
              variant="secondary"
              title={`1 serving (${hit.servingG} g)`}
              onPress={() => setGrams(String(hit.servingG))}
            />
          ) : null}
        </Row>
        <T size={22} bold>
          {macros.kcal} kcal
        </T>
        <T tone="muted">
          Protein {macros.proteinG} g · Carbs {macros.carbsG} g · Fat {macros.fatG} g
        </T>
      </Card>
      <Row style={{ flexWrap: 'wrap' }}>
        {MEALS.map((m) => (
          <Chip key={m} label={m[0].toUpperCase() + m.slice(1)} selected={meal === m} onPress={() => setMeal(m)} />
        ))}
      </Row>
      {error ? <T tone="danger">{error}</T> : null}
      <Button title="Add to today" onPress={save} busy={busy} disabled={!valid} />
    </Screen>
  );
}
