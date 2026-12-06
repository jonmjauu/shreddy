import { View } from 'react-native';

import { Row, T } from '@/components/ui';
import type { Macros } from '@/lib/types';
import { Space, useColors } from '@/lib/theme';

const fmt = (n: number) => Math.round(n).toLocaleString('en-GB');

/**
 * The day's food as a loaded barbell sleeve, same as the web Today page. Each plate is one
 * macro sized by the calories it brought in; the collar marks the calorie target and the
 * bare sleeve is what's left. Over target, plates run past the collar.
 */
export function Barbell({ totals, target }: { totals: Macros; target: number }) {
  const c = useColors();
  const plates = [
    { key: 'p', kcal: totals.proteinG * 4, color: c.protein },
    { key: 'c', kcal: totals.carbsG * 4, color: c.carbs },
    { key: 'f', kcal: totals.fatG * 9, color: c.fat },
  ];
  const sum = plates.reduce((a, p) => a + p.kcal, 0);
  const scale = Math.max(target, totals.kcal, 1);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${fmt(totals.kcal)} of ${fmt(target)} kcal eaten`}
      style={{ flexDirection: 'row', alignItems: 'center', height: 64 }}>
      <View
        style={{
          width: 16,
          height: 8,
          backgroundColor: c.bar,
          borderTopLeftRadius: 2,
          borderBottomLeftRadius: 2,
        }}
      />
      <View
        style={{
          width: 7,
          height: 34,
          borderRadius: 2,
          backgroundColor: c.text,
          opacity: 0.8,
        }}
      />
      <View style={{ flex: 1, height: '100%', justifyContent: 'center' }}>
        <View
          style={{
            height: 10,
            backgroundColor: c.bar,
            borderTopRightRadius: 2,
            borderBottomRightRadius: 2,
          }}
        />
        <View
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 2,
            width: `${(totals.kcal / scale) * 100}%`,
            flexDirection: 'row',
            gap: 2,
          }}>
          {sum > 0
            ? plates.map((p) =>
                p.kcal > 0 ? (
                  <View
                    key={p.key}
                    style={{
                      flexGrow: p.kcal,
                      flexBasis: 0,
                      minWidth: 4,
                      borderRadius: 3,
                      backgroundColor: p.color,
                      borderRightWidth: 3,
                      borderRightColor: 'rgba(0,0,0,0.18)',
                    }}
                  />
                ) : null,
              )
            : null}
        </View>
        <View
          style={{
            position: 'absolute',
            left: `${(target / scale) * 100}%`,
            marginLeft: -3,
            width: 6,
            height: 28,
            borderRadius: 2,
            backgroundColor: c.text,
            borderWidth: 2,
            borderColor: c.background,
          }}
        />
      </View>
    </View>
  );
}

/** Big "kcal left" number, the barbell and the three macros in grams. */
export function FoodToday({
  totals,
  goal,
}: {
  totals: Macros;
  goal: { kcalTarget: number; proteinG: number; carbsG: number; fatG: number };
}) {
  const c = useColors();
  const left = goal.kcalTarget - totals.kcal;
  const macros = [
    {
      label: 'Protein',
      value: totals.proteinG,
      target: goal.proteinG,
      color: c.protein,
    },
    {
      label: 'Carbs',
      value: totals.carbsG,
      target: goal.carbsG,
      color: c.carbs,
    },
    { label: 'Fat', value: totals.fatG, target: goal.fatG, color: c.fat },
  ];
  return (
    <View style={{ gap: Space.sm }}>
      <Row style={{ alignItems: 'flex-end' }} gap={Space.md}>
        <T display size={84} style={{ lineHeight: 80 }}>
          {fmt(Math.abs(left))}
        </T>
        <View style={{ paddingBottom: 8 }}>
          <T size={17} tone="muted">
            {left >= 0 ? 'kcal left' : 'kcal over'}
          </T>
          <T size={13} tone="muted">
            {fmt(totals.kcal)} of {fmt(goal.kcalTarget)} eaten
          </T>
        </View>
      </Row>
      <Barbell totals={totals} target={goal.kcalTarget} />
      <Row gap={Space.md} style={{ alignItems: 'flex-start' }}>
        {macros.map((m) => (
          <Row key={m.label} gap={Space.sm} style={{ flex: 1, alignItems: 'flex-start' }}>
            <View
              style={{
                width: 5,
                height: 30,
                marginTop: 3,
                borderRadius: 2,
                backgroundColor: m.color,
              }}
            />
            <View>
              <T size={13} tone="muted">
                {m.label}
              </T>
              <T display size={24} style={{ lineHeight: 26 }}>
                {fmt(m.value)}
                <T size={15} tone="muted">
                  {' '}
                  / {fmt(m.target)} g
                </T>
              </T>
            </View>
          </Row>
        ))}
      </Row>
    </View>
  );
}
