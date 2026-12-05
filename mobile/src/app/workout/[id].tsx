import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';

import { RestTimerCard, useRestTimer } from '@/components/rest-timer';
import { Button, Card, Chip, ErrorNote, Field, Loading, Row, Screen, T } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { useClient } from '@/lib/auth';
import { enqueue } from '@/lib/queue';
import { Space, useColors } from '@/lib/theme';
import type { WorkoutView } from '@/lib/types';
import { useLoad } from '@/lib/use-load';

type Item = WorkoutView['exercises'][number];
const DEFAULT_REST = 120;

export default function WorkoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const client = useClient();
  const { data, error, reload, setData } = useLoad(() => client.workout(id));
  const timer = useRestTimer();
  const [prs, setPrs] = useState<string[]>([]);
  const [finishing, setFinishing] = useState(false);

  if (!data) return error ? <Screen><ErrorNote error={error} onRetry={reload} /></Screen> : <Loading />;
  const done = data.workout.endedAt !== null;

  async function logSet(item: Item, reps: number, weightKg: number | null) {
    const exerciseId = item.exercise!.id;
    try {
      const r = await client.logSet(id, { exerciseId, reps, weightKg });
      setPrs(r.prs.map((p) => `${item.exercise!.name}: ${p.label}`));
      timer.start(r.restSeconds || DEFAULT_REST);
      reload();
    } catch (e) {
      if (!(e instanceof ApiError && e.offline)) throw e;
      // Offline: queue it (lands in this running workout on sync) and show it straight away.
      await enqueue({ kind: 'set', at: new Date().toISOString(), exerciseId, reps, weightKg });
      timer.start(DEFAULT_REST);
      setData({
        ...data!,
        exercises: data!.exercises.map((x) =>
          x === item
            ? {
                ...x,
                swaps: null,
                sets: [
                  ...x.sets,
                  {
                    id: `local-${x.sets.length}`,
                    workoutId: id,
                    exerciseId,
                    setNo: x.sets.length + 1,
                    reps,
                    weightKg,
                    rpe: null,
                    isWarmup: false,
                  },
                ],
              }
            : x,
        ),
      });
    }
  }

  function finish() {
    Alert.alert('Finish workout?', undefined, [
      { text: 'Keep going', style: 'cancel' },
      {
        text: 'Finish',
        onPress: async () => {
          setFinishing(true);
          try {
            await client.finishWorkout(id, null);
            await timer.stop();
            router.back();
          } catch (e) {
            Alert.alert("Couldn't finish", e instanceof Error ? e.message : undefined);
          } finally {
            setFinishing(false);
          }
        },
      },
    ]);
  }

  const totalSets = data.exercises.reduce((t, x) => t + x.sets.length, 0);
  return (
    <Screen>
      <Stack.Screen options={{ title: done ? 'Workout' : 'Workout in progress' }} />
      {data.program ? (
        <T tone="muted">
          {data.program.name} · week {data.program.week} of {data.program.totalWeeks}
          {data.program.deloadWeek ? ' · deload week' : ''}
        </T>
      ) : null}
      <ErrorNote error={error} />
      <RestTimerCard timer={timer} />
      {prs.length ? (
        <Card>
          <T bold tone="brand">New personal record 🎉</T>
          {prs.map((p) => (
            <T key={p}>{p}</T>
          ))}
        </Card>
      ) : null}
      {data.exercises.map((item) =>
        item.exercise ? (
          <ExerciseCard
            key={item.exercise.id}
            item={item}
            done={done}
            onLog={(reps, kg) => logSet(item, reps, kg)}
            onSwap={async (toId) => {
              await client.swap(id, item.exercise!.id, toId);
              reload();
            }}
          />
        ) : null,
      )}
      {data.exercises.length === 0 ? (
        <T tone="muted">This workout has no exercises yet. Add them on the website.</T>
      ) : null}
      {!done ? (
        <Button
          title={totalSets ? 'Finish workout' : 'Finish (no sets logged)'}
          variant={totalSets ? 'primary' : 'secondary'}
          busy={finishing}
          onPress={finish}
        />
      ) : null}
    </Screen>
  );
}

function ExerciseCard({
  item,
  done,
  onLog,
  onSwap,
}: {
  item: Item;
  done: boolean;
  onLog: (reps: number, weightKg: number | null) => Promise<void>;
  onSwap: (toId: string) => Promise<void>;
}) {
  const c = useColors();
  const ex = item.exercise!;
  const sug = item.suggestion;
  const last = item.sets.at(-1);
  const bodyweight = (ex.equipment ?? '').toLowerCase() === 'bodyweight';
  const [reps, setReps] = useState(String(last?.reps ?? sug?.reps ?? ''));
  const [kg, setKg] = useState(
    String(last?.weightKg ?? sug?.weightKg ?? '').replace('null', ''),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSwaps, setShowSwaps] = useState(false);

  const r = Number(reps);
  const w = kg.trim() === '' ? null : Number(kg.replace(',', '.'));
  const valid = r >= 1 && r <= 500 && (w === null || (w >= 0 && w <= 1000));

  async function log() {
    setBusy(true);
    setError(null);
    try {
      await onLog(Math.round(r), w);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not log the set');
    } finally {
      setBusy(false);
    }
  }

  const swaps = item.swaps ? [...item.swaps.equipment, ...item.swaps.injury] : [];
  const uniqueSwaps = swaps.filter((s, i) => swaps.findIndex((x) => x.id === s.id) === i);

  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <T bold size={17} style={{ flexShrink: 1 }}>
          {ex.name}
        </T>
        {uniqueSwaps.length && !done ? (
          <Button small variant="secondary" title="Swap" onPress={() => setShowSwaps((v) => !v)} />
        ) : null}
      </Row>
      {sug ? (
        <T size={13} tone={sug.kind === 'deload' || sug.kind === 'deload-week' ? 'warn' : 'muted'}>
          Today: {sug.sets} × {sug.reps}
          {sug.weightKg !== null ? ` @ ${sug.weightKg} kg` : ''} · {sug.reason}
        </T>
      ) : null}
      {item.lastTime.length ? (
        <T size={13} tone="muted">
          Last time: {item.lastTime.map((s) => `${s.reps}${s.weightKg !== null ? `×${s.weightKg}` : ''}`).join(', ')}
        </T>
      ) : null}

      {showSwaps ? (
        <View style={{ gap: Space.xs }}>
          <T size={13} tone="muted">Swap for (same muscles):</T>
          <Row style={{ flexWrap: 'wrap' }}>
            {uniqueSwaps.map((s) => (
              <Chip key={s.id} label={s.name} onPress={() => onSwap(s.id)} />
            ))}
          </Row>
        </View>
      ) : null}

      {item.sets.map((s) => (
        <Row key={s.id} style={{ borderTopWidth: 1, borderTopColor: c.border, paddingTop: 4 }}>
          <T tone="muted" style={{ width: 52 }}>
            Set {s.setNo}
          </T>
          <T>
            {s.reps} reps{s.weightKg !== null ? ` × ${s.weightKg} kg` : ''}
            {s.isWarmup ? ' (warm-up)' : ''}
          </T>
        </Row>
      ))}

      {!done ? (
        <Row style={{ alignItems: 'flex-end' }}>
          <View style={{ flex: 1 }}>
            <Field label="Reps" value={reps} onChangeText={setReps} keyboardType="number-pad" selectTextOnFocus />
          </View>
          <View style={{ flex: 1 }}>
            <Field
              label={bodyweight ? 'Extra kg' : 'kg'}
              value={kg}
              onChangeText={setKg}
              keyboardType="decimal-pad"
              placeholder={bodyweight ? '0' : ''}
              selectTextOnFocus
            />
          </View>
          <Button title="Log" onPress={log} busy={busy} disabled={!valid} />
        </Row>
      ) : null}
      {error ? <T tone="danger">{error}</T> : null}
    </Card>
  );
}
