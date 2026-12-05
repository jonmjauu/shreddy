import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import type { ApiError } from '@/lib/api';
import { Space, useColors } from '@/lib/theme';

export function Screen({
  children,
  refreshing,
  onRefresh,
}: {
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  const c = useColors();
  return (
    <ScrollView
      style={{ backgroundColor: c.background }}
      contentContainerStyle={styles.screen}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={c.muted} />
        ) : undefined
      }>
      {children}
    </ScrollView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const c = useColors();
  return (
    <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }, style]}>
      {children}
    </View>
  );
}

type Tone = 'default' | 'muted' | 'brand' | 'danger' | 'warn';

export function T({
  children,
  size = 15,
  bold,
  tone = 'default',
  style,
  numberOfLines,
  selectable,
}: {
  children: ReactNode;
  size?: number;
  bold?: boolean;
  tone?: Tone;
  style?: TextStyle;
  numberOfLines?: number;
  selectable?: boolean;
}) {
  const c = useColors();
  const color = { default: c.text, muted: c.muted, brand: c.brand, danger: c.danger, warn: c.warn }[
    tone
  ];
  return (
    <Text
      numberOfLines={numberOfLines}
      selectable={selectable}
      style={[{ color, fontSize: size, fontWeight: bold ? '600' : '400' }, style]}>
      {children}
    </Text>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  busy,
  small,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  busy?: boolean;
  small?: boolean;
  style?: ViewStyle;
}) {
  const c = useColors();
  const bg = variant === 'primary' ? c.brand : variant === 'danger' ? c.danger : c.card;
  const fg = variant === 'secondary' ? c.text : '#ffffff';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || busy}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        {
          backgroundColor: bg,
          borderColor: variant === 'secondary' ? c.border : bg,
          opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
        },
        style,
      ]}>
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : (
        <Text style={{ color: fg, fontWeight: '600', fontSize: small ? 14 : 16 }}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Field({ label, ...props }: TextInputProps & { label?: string }) {
  const c = useColors();
  return (
    <View style={{ gap: Space.xs, flexGrow: 1 }}>
      {label ? <T size={13} tone="muted">{label}</T> : null}
      <TextInput
        placeholderTextColor={c.muted}
        {...props}
        style={[
          styles.input,
          { color: c.text, borderColor: c.border, backgroundColor: c.background },
          props.style,
        ]}
      />
    </View>
  );
}

export function Row({
  children,
  style,
  gap = Space.sm,
}: {
  children: ReactNode;
  style?: ViewStyle;
  gap?: number;
}) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

/** Progress bar; turns red when over target. */
export function Bar({ value, max }: { value: number; max: number }) {
  const c = useColors();
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <View style={[styles.bar, { backgroundColor: c.border }]}>
      <View
        style={{
          width: `${pct * 100}%`,
          height: '100%',
          borderRadius: 4,
          backgroundColor: value > max * 1.05 ? c.danger : c.brand,
        }}
      />
    </View>
  );
}

export function Loading() {
  return (
    <View style={styles.center}>
      <ActivityIndicator />
    </View>
  );
}

export function ErrorNote({ error, onRetry }: { error: ApiError | null; onRetry?: () => void }) {
  if (!error) return null;
  return (
    <Card>
      <T tone={error.offline ? 'warn' : 'danger'}>
        {error.offline ? "You're offline. Showing what was loaded last." : error.message}
      </T>
      {onRetry ? <Button small variant="secondary" title="Try again" onPress={onRetry} /> : null}
    </Card>
  );
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityState={{ selected }}
      style={[
        styles.chip,
        { borderColor: selected ? c.brand : c.border, backgroundColor: selected ? c.brand : 'transparent' },
      ]}>
      <Text style={{ color: selected ? '#fff' : c.text, fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { padding: Space.lg, gap: Space.md, paddingBottom: 120 },
  card: {
    borderRadius: 14,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    padding: Space.lg,
    gap: Space.sm,
  },
  button: {
    minHeight: 48,
    borderRadius: 12,
    borderCurve: 'continuous',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Space.lg,
  },
  buttonSmall: { minHeight: 36, paddingHorizontal: Space.md, borderRadius: 10 },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: Space.md,
    fontSize: 16,
  },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Space.xl },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
});

/** Large title at the top of a tab (tabs have no navigation bar). */
export function Heading({ title, right }: { title: string; right?: ReactNode }) {
  return (
    // On web (used only for testing) the tab bar floats over the top of the page.
    <Row style={{ justifyContent: 'space-between', paddingTop: Platform.OS === 'web' ? 72 : Space.sm }}>
      <T size={32} bold numberOfLines={1} style={{ flexShrink: 1 }}>
        {title}
      </T>
      {right}
    </Row>
  );
}
