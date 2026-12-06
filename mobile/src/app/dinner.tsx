import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Chip, Field, Row, Screen, T } from '@/components/ui';
import { useClient } from '@/lib/auth';
import { localDay } from '@/lib/day';
import { Space, useColors } from '@/lib/theme';
import type { DinnerFood, DinnerPlan, DinnerRole, DinnerSuggestion } from '@/lib/types';

const ROLES: { role: DinnerRole; label: string }[] = [
  { role: 'protein', label: 'Protein' },
  { role: 'starch', label: 'Carbs' },
  { role: 'veg', label: 'Vegetables' },
  { role: 'sauce', label: 'Sauce or fat' },
];
const RESERVES = [0, 150, 300];

/**
 * Dinner planner: type the main ("300 g entrecôte"), pick sides, and every portion is sized
 * by the server so the plate fits what's left of today.
 */
export default function DinnerScreen() {
  const client = useClient();
  const c = useColors();
  const [text, setText] = useState('');
  const [reserve, setReserve] = useState(0);
  const [s, setS] = useState<DinnerSuggestion | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [useAll, setUseAll] = useState(true);
  const [plan, setPlan] = useState<DinnerPlan | null>(null);
  const [busy, setBusy] = useState<'suggest' | 'plan' | 'log' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [logged, setLogged] = useState<string | null>(null);

  async function suggest() {
    setBusy('suggest');
    setError(null);
    setLogged(null);
    try {
      const r = await client.suggestDinner(text, reserve, localDay());
      setS(r);
      setSelected(r.selected);
      setUseAll(true);
      setPlan(r.plan);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not plan that');
    } finally {
      setBusy(null);
    }
  }

  async function replan(next: { selected?: string[]; useAll?: boolean; reserve?: number }) {
    if (!s) return;
    const sel = next.selected ?? selected;
    const all = next.useAll ?? useAll;
    const res = next.reserve ?? reserve;
    setSelected(sel);
    setUseAll(all);
    setReserve(res);
    setLogged(null);
    setBusy('plan');
    try {
      setPlan(
        await client.planDinner({
          main: s.main,
          mainGrams: all ? s.mainGrams : null,
          sides: s.options.filter((o) => sel.includes(o.name)),
          reserveKcal: res,
          day: localDay(),
        }),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not re-plan');
    } finally {
      setBusy(null);
    }
  }

  async function log() {
    if (!plan) return;
    setBusy('log');
    try {
      const r = await client.logDinner(
        plan.parts.map(({ grams, macros: _m, ...food }) => ({ food, grams })),
        localDay(),
      );
      setLogged(`Logged ${r.logs.length} items as dinner.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not log it');
    } finally {
      setBusy(null);
    }
  }

  const toggle = (o: DinnerFood) =>
    replan({
      selected: selected.includes(o.name)
        ? selected.filter((n) => n !== o.name)
        : [...selected, o.name],
    });

  return (
    <Screen>
      <Card>
        <T tone="muted" size={14}>
          Type the main, with grams if you know them. Shreddy suggests sides and sizes everything
          to fit what&apos;s left today.
        </T>
        <Field
          placeholder="e.g. 300 g entrecôte"
          value={text}
          onChangeText={setText}
          returnKeyType="go"
          onSubmitEditing={suggest}
          autoFocus
        />
        <T size={13} tone="muted">
          Keep back for later
        </T>
        <Row>
          {RESERVES.map((r) => (
            <Chip
              key={r}
              label={r ? `${r} kcal` : 'Nothing'}
              selected={reserve === r}
              onPress={() => (s ? replan({ reserve: r }) : setReserve(r))}
            />
          ))}
        </Row>
        <Button
          title="Plan dinner"
          onPress={suggest}
          busy={busy === 'suggest'}
          disabled={text.trim().length < 2}
        />
        {error ? <T tone="danger">{error}</T> : null}
      </Card>

      {s && plan ? (
        <>
          <Card>
            <Row style={{ justifyContent: 'space-between' }}>
              <T bold size={17}>
                Your plate
              </T>
              <T tone="muted" size={13}>
                {plan.totals.kcal} / {plan.target.kcal} kcal
              </T>
            </Row>
            {plan.parts.map((p) => (
              <Row
                key={p.name}
                style={{
                  justifyContent: 'space-between',
                  borderTopWidth: 1,
                  borderTopColor: c.border,
                  paddingTop: Space.xs,
                }}>
                <View style={{ flexShrink: 1 }}>
                  <T>{p.name}</T>
                  <T size={12} tone="muted">
                    {p.macros.kcal} kcal · P {p.macros.proteinG} · C {p.macros.carbsG} · F{' '}
                    {p.macros.fatG}
                  </T>
                </View>
                <T bold size={17}>
                  {p.grams} g
                </T>
              </Row>
            ))}
            <T size={13} tone="muted">
              Total P {plan.totals.proteinG} g · C {plan.totals.carbsG} g · F {plan.totals.fatG} g
              {s.personal ? '' : ' (typical dinner; set a goal on the website for yours)'}
            </T>
            {s.mainGrams !== null ? (
              <Row style={{ flexWrap: 'wrap' }}>
                <Chip
                  label={`Use all ${s.mainGrams} g`}
                  selected={useAll}
                  onPress={() => replan({ useAll: true })}
                />
                <Chip
                  label="Size the main for me"
                  selected={!useAll}
                  onPress={() => replan({ useAll: false })}
                />
              </Row>
            ) : null}
            {plan.notes.map((n) => (
              <T key={n} tone="warn" size={13}>
                {n}
              </T>
            ))}
            <Button title="Log as dinner" onPress={log} busy={busy === 'log'} />
            {logged ? <T tone="brand">{logged}</T> : null}
          </Card>

          <Card>
            <T bold>Sides</T>
            <T size={13} tone="muted">
              Tap to add or remove; portions update to stay on target.
              {s.source === 'ai' ? ' Ideas by AI, amounts by Shreddy.' : ''}
            </T>
            {s.note ? <T size={13} tone="warn">{s.note}</T> : null}
            {ROLES.filter(({ role }) => s.options.some((o) => o.role === role)).map(
              ({ role, label }) => (
                <View key={role} style={{ gap: Space.xs }}>
                  <T size={12} tone="muted">
                    {label.toUpperCase()}
                  </T>
                  <Row style={{ flexWrap: 'wrap' }}>
                    {s.options
                      .filter((o) => o.role === role)
                      .map((o) => (
                        <Chip
                          key={o.name}
                          label={`${o.name}${o.inPantry ? ' · have it' : ''}`}
                          selected={selected.includes(o.name)}
                          onPress={() => toggle(o)}
                        />
                      ))}
                  </Row>
                </View>
              ),
            )}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
