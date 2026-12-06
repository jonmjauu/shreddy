import { useEffect, useRef, useState } from 'react';

import { cancelNotification, scheduleRestDone } from '@/lib/notify';

import { Button, Card, Row, T } from './ui';

/**
 * Counts down between sets. A local notification fires at zero, so it still works with the
 * phone locked or the app in the background.
 */
export function useRestTimer() {
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [left, setLeft] = useState(0);
  const notification = useRef<string | null>(null);

  useEffect(() => {
    if (endsAt === null) return;
    const tick = () => {
      const s = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) setEndsAt(null);
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [endsAt]);

  async function start(seconds: number) {
    await cancelNotification(notification.current);
    setEndsAt(Date.now() + seconds * 1000);
    notification.current = await scheduleRestDone(seconds);
  }

  async function stop() {
    await cancelNotification(notification.current);
    notification.current = null;
    setEndsAt(null);
    setLeft(0);
  }

  async function add(seconds: number) {
    if (endsAt === null) return;
    await start(Math.max(1, Math.round((endsAt - Date.now()) / 1000) + seconds));
  }

  return { running: endsAt !== null, left, start, stop, add };
}

export function RestTimerCard({ timer }: { timer: ReturnType<typeof useRestTimer> }) {
  if (!timer.running) return null;
  const m = Math.floor(timer.left / 60);
  const s = String(timer.left % 60).padStart(2, '0');
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <T bold>Rest</T>
        <T size={28} bold tone="brand" style={{ fontVariant: ['tabular-nums'] }}>
          {m}:{s}
        </T>
      </Row>
      <Row>
        <Button small variant="secondary" title="+30 s" onPress={() => timer.add(30)} />
        <Button small variant="secondary" title="Skip" onPress={timer.stop} />
      </Row>
    </Card>
  );
}
