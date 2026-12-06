import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { FoodToday } from '@/components/barbell';
import {
  Button,
  Heading,
  Card,
  Chip,
  ErrorNote,
  Field,
  Loading,
  Row,
  Screen,
  T,
} from '@/components/ui';
import { useClient } from '@/lib/auth';
import { localDay, round } from '@/lib/day';
import { enqueue, flush, pendingCount, subscribe } from '@/lib/queue';
import { Space, useColors } from '@/lib/theme';
import { useLoad } from '@/lib/use-load';

const MOODS = ['😣', '😕', '😐', '🙂', '😄'];

export default function TodayScreen() {
  const client = useClient();
  const c = useColors();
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

  if (!data)
    return error ? (
      <Screen>
        <ErrorNote error={error} onRetry={refresh} />
      </Screen>
    ) : (
      <Loading />
    );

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
      {note ? (
        <T tone="brand" size={13}>
          {note}
        </T>
      ) : null}

      <View style={{ gap: Space.md, paddingVertical: Space.sm }}>
        {goal ? (
          <FoodToday totals={data.totals} goal={goal} />
        ) : (
          <>
            <T display size={44} style={{ lineHeight: 46 }}>
              Set your goal to load the bar
            </T>
            <T tone="muted">
              {Math.round(data.totals.kcal)} kcal so far. Set a goal on the website to see targets.
            </T>
          </>
        )}
        <Row>
          <Button small variant="secondary" title="Log food" onPress={() => router.push('/food')} />
          <Button
            small
            variant="secondary"
            title="Plan dinner"
            onPress={() => router.push('/dinner')}
          />
        </Row>
      </View>

      {data.activeWorkout ? (
        <Card>
          <T bold>Workout in progress</T>
          <Button
            title="Continue workout"
            onPress={() => router.push(`/workout/${data.activeWorkout!.id}`)}
          />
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
        <Row style={{ justifyContent: 'space-between' }}>
          <T bold>Water</T>
          <T size={13} tone="muted">
            {((data.habit?.waterMl ?? 0) / 1000).toFixed(2)} of 2.5 L
          </T>
        </Row>
        <View
          accessible
          accessibilityLabel={`${Math.min(10, Math.floor((data.habit?.waterMl ?? 0) / 250))} of 10 glasses`}
          style={{ flexDirection: 'row', gap: 4 }}>
          {Array.from({ length: 10 }, (_, i) => {
            const full = i < Math.floor((data.habit?.waterMl ?? 0) / 250);
            return (
              <View
                key={i}
                style={{
                  flex: 1,
                  height: 26,
                  borderWidth: 2,
                  borderTopWidth: 0,
                  borderBottomLeftRadius: 4,
                  borderBottomRightRadius: 4,
                  borderColor: full ? c.text : c.border,
                  backgroundColor: full ? c.text : 'transparent',
                  opacity: full ? 0.75 : 1,
                }}
              />
            );
          })}
        </View>
        <Row>
          {[250, 500].map((ml) => (
            <Button
              key={ml}
              small
              variant="secondary"
              title={`Add ${ml} ml`}
              onPress={() => quick({ kind: 'water', day, ml }, `Added ${ml} ml.`)}
            />
          ))}
        </Row>
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <T bold>Daily score</T>
          <T display size={40} style={{ lineHeight: 42 }}>
            {data.score.score}
            <T size={15} tone="muted">
              {' '}
              / 100
            </T>
          </T>
        </Row>
        <View style={{ flexDirection: 'row', gap: 2, height: 8 }}>
          {data.score.parts.map((p) => (
            <View
              key={p.key}
              style={{
                flexGrow: p.max,
                borderRadius: 1,
                backgroundColor: p.points ? c.brand : c.border,
              }}
            />
          ))}
        </View>
        <T size={13} tone="muted">
          {data.score.parts.filter((p) => !p.points).length
            ? `Still open: ${data.score.parts
                .filter((p) => !p.points)
                .map((p) => p.label.toLowerCase())
                .join(', ')}.`
            : 'Everything ticked off today.'}
        </T>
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
          <View>
            <Row style={{ alignItems: 'flex-end' }}>
              <T display size={48} style={{ lineHeight: 48 }}>
                {round(data.weight.avg7, 1).toFixed(1)}
              </T>
              <T size={13} tone="muted" style={{ paddingBottom: 6 }}>
                kg, 7-day average
              </T>
            </Row>
            {data.weight.weekChange !== null ? (
              <T size={13} tone={data.weight.weekChange < 0 ? 'brand' : 'muted'}>
                {data.weight.weekChange > 0 ? '+' : ''}
                {data.weight.weekChange} kg this week
              </T>
            ) : null}
          </View>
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
