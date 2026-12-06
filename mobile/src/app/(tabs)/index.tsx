import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Bar, Button, Heading, Card, Chip, ErrorNote, Field, Loading, Row, Screen, T } from '@/components/ui';
import { useClient } from '@/lib/auth';
import { localDay, round } from '@/lib/day';
import { enqueue, flush, pendingCount, subscribe } from '@/lib/queue';
import { Space } from '@/lib/theme';
import { useLoad } from '@/lib/use-load';

const MOODS = ['😣', '😕', '😐', '🙂', '😄'];

export default function TodayScreen() {
  const client = useClient();
  const { data, error, refreshing, refresh, reload } = useLoad(() => client.today(localDay()));
  const [pending, setPending] = useState(0);
  const [weight, setWeight] = useState('');
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    pendingCount().then(setPending);
    return subscribe(setPending);
  }, []);

  /** Quick logs go through the offline queue, so they work without signal too. */
  async function quick(op: Parameters<typeof enqueue>[0], done: string) {
    await enqueue(op);
    const sent = await flush(client);
    setNote(sent ? done : `${done} Saved on the phone, will sync when you're online.`);
    if (sent) reload();
  }

  if (!data) return error ? <Screen><ErrorNote error={error} onRetry={refresh} /></Screen> : <Loading />;

  const goal = data.goal;
  const day = data.day;
  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Heading title={data.profile?.displayName ? `Hi ${data.profile.displayName}` : 'Today'} />
      <ErrorNote error={error} />
      {pending > 0 ? (
        <T tone="warn" size={13}>
          {pending} change{pending === 1 ? '' : 's'} waiting to sync
        </T>
      ) : null}
      {note ? <T tone="brand" size={13}>{note}</T> : null}

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <T bold>Daily score</T>
          <T size={28} bold tone="brand">
            {data.score.score}
          </T>
        </Row>
        <T size={13} tone="muted">
          {data.score.parts.map((p) => `${p.label} ${p.points}/${p.max}`).join(' · ')}
        </T>
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <T bold>Calories</T>
          <T tone="muted">
            {Math.round(data.totals.kcal)}
            {goal ? ` / ${goal.kcalTarget} kcal` : ' kcal'}
          </T>
        </Row>
        {goal ? (
          <>
            <Bar value={data.totals.kcal} max={goal.kcalTarget} />
            <T size={13} tone="muted">
              {data.remaining && data.remaining.kcal >= 0
                ? `${Math.round(data.remaining.kcal)} kcal left`
                : `${Math.round(-(data.remaining?.kcal ?? 0))} kcal over`}
            </T>
            {(
              [
                ['Protein', data.totals.proteinG, goal.proteinG],
                ['Carbs', data.totals.carbsG, goal.carbsG],
                ['Fat', data.totals.fatG, goal.fatG],
              ] as const
            ).map(([label, v, max]) => (
              <View key={label} style={{ gap: 2 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <T size={13}>{label}</T>
                  <T size={13} tone="muted">
                    {Math.round(v)} / {max} g
                  </T>
                </Row>
                <Bar value={v} max={max} />
              </View>
            ))}
          </>
        ) : (
          <T size={13} tone="muted">Set a goal on the website to see targets.</T>
        )}
        <Row>
          <Button small variant="secondary" title="Log food" onPress={() => router.push('/food')} />
          <Button small variant="secondary" title="Plan dinner" onPress={() => router.push('/dinner')} />
        </Row>
      </Card>

      {data.activeWorkout ? (
        <Card>
          <T bold>Workout in progress</T>
          <Button title="Continue workout" onPress={() => router.push(`/workout/${data.activeWorkout!.id}`)} />
        </Card>
      ) : data.program && !data.program.finished ? (
        <Card>
          <T bold>{data.program.name}</T>
          <T size={13} tone="muted">
            Week {data.program.week} of {data.program.totalWeeks}
            {data.program.deloadWeek ? ' · deload week' : ''}
          </T>
          {data.program.nextName ? <T>Next: {data.program.nextName}</T> : null}
          <Button
            title="Start workout"
            onPress={async () => {
              const { workout } = await client.startWorkout(data.program!.nextRoutineId);
              router.push(`/workout/${workout.id}`);
            }}
          />
        </Card>
      ) : null}

      <Card>
        <T bold>Water</T>
        <T tone="muted">{((data.habit?.waterMl ?? 0) / 1000).toFixed(2)} L today</T>
        <Row>
          {[250, 500].map((ml) => (
            <Button
              key={ml}
              small
              variant="secondary"
              title={`+${ml} ml`}
              onPress={() => quick({ kind: 'water', day, ml }, `Added ${ml} ml.`)}
            />
          ))}
        </Row>
      </Card>

      <Card>
        <T bold>Mood</T>
        <Row>
          {MOODS.map((m, i) => (
            <Chip
              key={m}
              label={m}
              selected={data.habit?.mood === i + 1}
              onPress={() =>
                quick(
                  {
                    kind: 'habit',
                    day,
                    mood: i + 1,
                    sleepH: data.habit?.sleepH ?? null,
                    steps: data.habit?.steps ?? null,
                  },
                  'Mood saved.',
                )
              }
            />
          ))}
        </Row>
        <T size={13} tone="muted">
          Sleep {data.habit?.sleepH ?? '–'} h · Steps {data.habit?.steps?.toLocaleString() ?? '–'}
        </T>
      </Card>

      <Card>
        <T bold>Weight</T>
        {data.weight ? (
          <T tone="muted">
            {data.weight.kg} kg · 7-day average {round(data.weight.avg7, 1)} kg
            {data.weight.weekChange !== null
              ? ` (${data.weight.weekChange > 0 ? '+' : ''}${data.weight.weekChange} kg this week)`
              : ''}
          </T>
        ) : (
          <T tone="muted">No weigh-ins yet.</T>
        )}
        <Row style={{ alignItems: 'flex-end' }}>
          <Field
            placeholder="kg"
            keyboardType="decimal-pad"
            value={weight}
            onChangeText={setWeight}
          />
          <Button
            small
            title="Save"
            disabled={!(Number(weight.replace(',', '.')) >= 20)}
            onPress={async () => {
              const kg = Number(weight.replace(',', '.'));
              setWeight('');
              await quick({ kind: 'weight', day, kg }, `Saved ${kg} kg.`);
            }}
          />
        </Row>
      </Card>

      {data.expiringSoon.length ? (
        <Card>
          <T bold>Use soon</T>
          {data.expiringSoon.map((p) => (
            <T key={p.name} size={14} tone="muted">
              {p.name}
              {p.expiresOn ? ` · ${p.expiresOn}` : ''}
            </T>
          ))}
        </Card>
      ) : null}
      <View style={{ height: Space.xl }} />
    </Screen>
  );
}
