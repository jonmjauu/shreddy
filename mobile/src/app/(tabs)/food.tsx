import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { Button, Card, ErrorNote, Field, Heading, Loading, Row, Screen, T } from '@/components/ui';
import { useClient } from '@/lib/auth';
import { localDay } from '@/lib/day';
import { openAddFood } from '@/lib/nav';
import { Space, useColors } from '@/lib/theme';
import { MEALS, type FoodHit, type FoodLog } from '@/lib/types';
import { useLoad } from '@/lib/use-load';

const MEAL_LABEL = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snack: 'Snacks' };

export default function FoodScreen() {
  const client = useClient();
  const c = useColors();
  const day = localDay();
  const logs = useLoad(() => client.foodLogs(day));
  const recent = useLoad(() => client.recentFoods());
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<FoodHit[] | null>(null);
  const [searching, setSearching] = useState(false);

  // Search as you type, after a short pause.
  useEffect(() => {
    const query = q.trim();
    if (query.length < 2) return;
    let live = true;
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const r = await client.searchFoods(query);
        if (live) setHits(r.hits);
      } catch {
        if (live) setHits([]);
      } finally {
        if (live) setSearching(false);
      }
    }, 350);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q, client]);

  function remove(log: FoodLog) {
    Alert.alert('Remove entry?', `${log.foodName}, ${log.grams} g`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await client.deleteFoodLog(log.id).catch(() => {});
          logs.reload();
        },
      },
    ]);
  }

  // Results only show while there's something to search for.
  const shownHits = q.trim().length >= 2 ? hits : null;
  const total = (logs.data?.logs ?? []).reduce((t, l) => t + l.kcal, 0);

  return (
    <Screen refreshing={logs.refreshing} onRefresh={logs.refresh}>
      <Heading
        title="Food"
        right={
          <Row>
            <Button small variant="secondary" title="Dinner" onPress={() => router.push('/dinner')} />
            <Button small title="Scan" onPress={() => router.push('/scan')} />
          </Row>
        }
      />
      <Field
        placeholder="Search foods, e.g. skyr or entrecôte"
        value={q}
        onChangeText={setQ}
        autoCorrect={false}
        clearButtonMode="while-editing"
        returnKeyType="search"
      />

      {shownHits !== null ? (
        <Card>
          <T bold>{searching ? 'Searching…' : shownHits.length ? 'Results (per 100 g)' : 'No matches'}</T>
          {shownHits.map((h, i) => (
            <Pressable
              key={`${h.source}:${h.externalId ?? h.localId ?? i}`}
              onPress={() => openAddFood(h, h.servingG ?? undefined)}
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, paddingVertical: 6 })}>
              <T numberOfLines={1}>
                {h.name}
                {h.brand ? <T tone="muted"> · {h.brand}</T> : null}
              </T>
              <T size={13} tone="muted">
                {Math.round(h.kcal)} kcal · P {h.proteinG} · C {h.carbsG} · F {h.fatG}
              </T>
            </Pressable>
          ))}
        </Card>
      ) : null}

      {shownHits === null && recent.data?.recent.length ? (
        <Card>
          <T bold>Recent</T>
          {recent.data.recent.map(({ food, lastGrams }) => (
            <Pressable
              key={food.id}
              onPress={() => openAddFood({ ...food, servingG: null, localId: food.id }, lastGrams)}
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, paddingVertical: 6 })}>
              <T numberOfLines={1}>{food.name}</T>
              <T size={13} tone="muted">
                last time {lastGrams} g · {Math.round((food.kcal * lastGrams) / 100)} kcal
              </T>
            </Pressable>
          ))}
        </Card>
      ) : null}

      <ErrorNote error={logs.error} />
      {!logs.data ? (
        logs.error ? null : <Loading />
      ) : (
        <>
          <T tone="muted">Today · {Math.round(total)} kcal</T>
          {MEALS.map((meal) => {
            const items = logs.data!.logs.filter((l) => l.meal === meal);
            return (
              <Card key={meal}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <T bold>{MEAL_LABEL[meal]}</T>
                  <T tone="muted" size={13}>
                    {Math.round(items.reduce((t, l) => t + l.kcal, 0))} kcal
                  </T>
                </Row>
                {items.length === 0 ? <T size={13} tone="muted">Nothing yet</T> : null}
                {items.map((l) => (
                  <Pressable key={l.id} onLongPress={() => remove(l)} delayLongPress={350}>
                    <View
                      style={{
                        paddingVertical: 4,
                        borderTopWidth: 1,
                        borderTopColor: c.border,
                        gap: 2,
                      }}>
                      <T numberOfLines={1}>{l.foodName}</T>
                      <T size={13} tone="muted">
                        {l.grams} g · {Math.round(l.kcal)} kcal · P {Math.round(l.proteinG)} g
                      </T>
                    </View>
                  </Pressable>
                ))}
              </Card>
            );
          })}
          <T size={12} tone="muted" style={{ textAlign: 'center', marginTop: Space.sm }}>
            Long-press an entry to remove it.
          </T>
        </>
      )}
    </Screen>
  );
}
