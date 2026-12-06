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
import { Fonts, Space, useColors } from '@/lib/theme';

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
  display,
  tone = 'default',
  style,
  numberOfLines,
  selectable,
}: {
  children: ReactNode;
  size?: number;
  bold?: boolean;
  /** Big Shoulders, for numbers and titles. */
  display?: boolean;
  tone?: Tone;
  style?: TextStyle;
  numberOfLines?: number;
  selectable?: boolean;
}) {
  const c = useColors();
  const color = {
    default: c.text,
    muted: c.muted,
    brand: c.brand,
    danger: c.danger,
    warn: c.warn,
  }[tone];
  return (
    <Text
      numberOfLines={numberOfLines}
      selectable={selectable}
      style={[
        {
          color,
          fontSize: size,
          fontFamily: display ? Fonts.display : bold ? Fonts.semibold : Fonts.regular,
          fontVariant: display ? ['tabular-nums'] : undefined,
        },
        style,
      ]}>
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
        <Text
          style={{
            color: fg,
            fontFamily: Fonts.semibold,
            fontSize: small ? 14 : 16,
          }}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

export function Field({ label, ...props }: TextInputProps & { label?: string }) {
  const c = useColors();
  return (
    <View style={{ gap: Space.xs, flexGrow: 1 }}>
      {label ? (
        <T size={13} tone="muted">
          {label}
        </T>
      ) : null}
      <TextInput
        placeholderTextColor={c.muted}
        {...props}
        style={[
          styles.input,
          {
            color: c.text,
            borderColor: c.border,
            backgroundColor: c.background,
            fontFamily: Fonts.regular,
          },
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
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>
  );
}

/** Progress bar; turns red when over target. */
export function Bar({ value, max, color }: { value: number; max: number; color?: string }) {
  const c = useColors();
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <View style={[styles.bar, { backgroundColor: c.border }]}>
      <View
        style={{
          width: `${pct * 100}%`,
          height: '100%',
          borderRadius: 4,
          backgroundColor: value > max * 1.05 ? c.danger : (color ?? c.brand),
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
        {
          borderColor: selected ? c.brand : c.border,
          backgroundColor: selected ? c.brand : 'transparent',
        },
      ]}>
      <Text
        style={{
          color: selected ? '#fff' : c.text,
          fontSize: 14,
          fontFamily: Fonts.medium,
        }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { padding: Space.lg, gap: Space.md, paddingBottom: 120 },
  card: {
    borderRadius: 6,
    borderWidth: 1,
    padding: Space.lg,
    gap: Space.sm,
  },
  button: {
    minHeight: 48,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Space.lg,
  },
  buttonSmall: { minHeight: 36, paddingHorizontal: Space.md, borderRadius: 6 },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: Space.md,
    fontSize: 16,
  },
  bar: { height: 8, borderRadius: 2, overflow: 'hidden' },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Space.xl,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
});

/** Large title at the top of a tab (tabs have no navigation bar). */
export function Heading({ title, right }: { title: string; right?: ReactNode }) {
  return (
    // On web (used only for testing) the tab bar floats over the top of the page.
    <Row
      style={{
        justifyContent: 'space-between',
        paddingTop: Platform.OS === 'web' ? 72 : Space.sm,
      }}>
      <T size={44} display numberOfLines={1} style={{ flexShrink: 1, lineHeight: 48 }}>
        {title}
      </T>
      {right}
    </Row>
  );
}
