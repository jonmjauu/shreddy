import { router } from 'expo-router';
import { useState } from 'react';

import { Button, Card, ErrorNote, Heading, Loading, Row, Screen, T } from '@/components/ui';
import { useClient } from '@/lib/auth';
import { useLoad } from '@/lib/use-load';

export default function TrainingScreen() {
  const client = useClient();
  const { data, error, refreshing, refresh } = useLoad(() => client.training());
  const [starting, setStarting] = useState<string | null>(null);

  async function start(routineId: string | null) {
    setStarting(routineId ?? 'empty');
    try {
      const { workout } = await client.startWorkout(routineId);
      router.push(`/workout/${workout.id}`);
    } finally {
      setStarting(null);
    }
  }

  if (!data) return error ? <Screen><ErrorNote error={error} onRetry={refresh} /></Screen> : <Loading />;

  const p = data.program;
  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Heading title="Training" />
      <ErrorNote error={error} />
      {data.activeWorkout ? (
        <Card>
          <T bold>Workout in progress</T>
          <T size={13} tone="muted">
            Started {new Date(data.activeWorkout.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </T>
          <Button title="Continue" onPress={() => router.push(`/workout/${data.activeWorkout!.id}`)} />
        </Card>
      ) : null}

      {p ? (
        <Card>
          <T bold>{p.name}</T>
          <T size={13} tone="muted">
            {p.finished
              ? 'Program finished. Pick a new one on the website.'
              : `Week ${p.week} of ${p.totalWeeks}${p.deloadWeek ? ' · deload week, lighter loads' : ''}`}
          </T>
          {!p.finished && !data.activeWorkout ? (
            <Button
              title={`Start ${data.routines.find((r) => r.id === p.nextRoutineId)?.name.split(': ').at(-1) ?? 'next workout'}`}
              busy={starting === p.nextRoutineId}
              onPress={() => start(p.nextRoutineId)}
            />
          ) : null}
        </Card>
      ) : null}

      {!data.activeWorkout ? (
        <Card>
          <T bold>Routines</T>
          {data.routines.length === 0 ? (
            <T size={13} tone="muted">No routines yet. Create one or pick a program on the website.</T>
          ) : null}
          {data.routines.map((r) => (
            <Row key={r.id} style={{ justifyContent: 'space-between' }}>
              <T style={{ flexShrink: 1 }} numberOfLines={1}>
                {r.name}
              </T>
              <Button small variant="secondary" title="Start" busy={starting === r.id} onPress={() => start(r.id)} />
            </Row>
          ))}
          <Button
            variant="secondary"
            title="Empty workout"
            busy={starting === 'empty'}
            onPress={() => start(null)}
          />
        </Card>
      ) : null}

      <Card>
        <T bold>Recent workouts</T>
        {data.history.length === 0 ? <T size={13} tone="muted">None yet.</T> : null}
        {data.history.map((w) => (
          <Row key={w.id} style={{ justifyContent: 'space-between' }}>
            <T size={14}>
              {new Date(w.startedAt).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}
            </T>
            <T size={14} tone="muted">
              {w.setCount} sets · {Math.round(w.volumeKg).toLocaleString()} kg
            </T>
          </Row>
        ))}
      </Card>
    </Screen>
  );
}
