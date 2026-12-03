import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { tr } from '@/i18n/tr';
import { colors, font, radius, space, toneBg, toneColor, type Tone } from '@/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function DemoBanner() {
  return (
    <View style={styles.demo}>
      <Ionicons name="flask-outline" size={16} color={colors.warn} />
      <Text style={styles.demoText}>{tr.common.demoBanner}</Text>
    </View>
  );
}

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  if (!scroll) {
    return <View style={styles.screen}>{children}</View>;
  }
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.screenContent}>
      <DemoBanner />
      {children}
    </ScrollView>
  );
}

export function Card({
  title,
  right,
  children,
  style,
}: {
  title?: string;
  right?: ReactNode;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.card, style]}>
      {(title || right) && (
        <View style={styles.cardHeader}>
          {title ? <Text style={styles.cardTitle}>{title}</Text> : <View />}
          {right}
        </View>
      )}
      {children}
    </View>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  icon,
  big,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  icon?: IconName;
  big?: boolean;
}) {
  const bg =
    variant === 'primary'
      ? colors.accent
      : variant === 'danger'
        ? colors.err
        : variant === 'secondary'
          ? colors.surfaceAlt
          : 'transparent';
  const fg = variant === 'primary' || variant === 'danger' ? '#fff' : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        big && styles.btnBig,
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 },
        variant === 'ghost' && styles.btnGhost,
      ]}
    >
      {icon && <Ionicons name={icon} size={big ? 26 : 20} color={fg} />}
      <Text style={[styles.btnText, big && styles.btnTextBig, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function KeyValue({ label, value, tone }: { label: string; value: string; tone?: Tone }) {
  return (
    <View style={styles.kv}>
      <Text style={styles.kvLabel}>{label}</Text>
      <Text style={[styles.kvValue, tone && { color: toneColor(tone) }]}>{value}</Text>
    </View>
  );
}

export function Segmented<K extends string>({
  options,
  value,
  onChange,
  disabled,
}: {
  options: readonly { key: K; label: string }[];
  value: K;
  onChange: (k: K) => void;
  disabled?: boolean;
}) {
  return (
    <View style={[styles.seg, disabled && { opacity: 0.5 }]}>
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Pressable
            key={o.key}
            accessibilityRole="button"
            accessibilityState={{ selected: active, disabled: !!disabled }}
            disabled={disabled}
            onPress={() => onChange(o.key)}
            style={[styles.segItem, active && styles.segItemActive]}
          >
            <Text style={[styles.segText, active && styles.segTextActive]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Notice({ tone, text }: { tone: Tone; text: string }) {
  const icon: IconName =
    tone === 'ok'
      ? 'checkmark-circle'
      : tone === 'warn'
        ? 'warning'
        : tone === 'err'
          ? 'close-circle'
          : 'information-circle';
  return (
    <View style={[styles.notice, { backgroundColor: toneBg(tone), borderColor: toneColor(tone) }]}>
      <Ionicons name={icon} size={20} color={toneColor(tone)} />
      <Text
        style={[
          styles.noticeText,
          { color: toneColor(tone) === colors.textDim ? colors.text : toneColor(tone) },
        ]}
      >
        {text}
      </Text>
    </View>
  );
}

/** Ondalık virgülü de kabul eden sayı alanı. Geçersiz girişte değeri değiştirmez. */
export function NumberField({
  label,
  value,
  onChange,
  editable = true,
  errorText,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  editable?: boolean;
  errorText?: string;
}) {
  const [text, setText] = useState(String(value).replace('.', ','));
  const [invalid, setInvalid] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={[styles.input, !editable && styles.inputLocked, invalid && styles.inputError]}
        value={editable ? text : String(value).replace('.', ',')}
        editable={editable}
        keyboardType="decimal-pad"
        onChangeText={(t) => {
          setText(t);
          const n = Number(t.replace(',', '.'));
          const ok = t.trim() !== '' && Number.isFinite(n) && n > 0;
          setInvalid(!ok);
          if (ok) onChange(n);
        }}
      />
      {invalid && errorText ? <Text style={styles.fieldError}>{errorText}</Text> : null}
    </View>
  );
}

export function TextField({
  label,
  value,
  onChange,
  secure,
  numeric,
  editable = true,
}: {
  label: string;
  value: string;
  onChange: (s: string) => void;
  secure?: boolean;
  numeric?: boolean;
  editable?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={[styles.input, !editable && styles.inputLocked]}
        value={value}
        editable={editable}
        onChangeText={onChange}
        secureTextEntry={secure}
        keyboardType={numeric ? 'number-pad' : 'default'}
        autoCapitalize="none"
        autoCorrect={false}
      />
    </View>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  // Geniş ekranda (tablet, laptop tarayıcısı) içerik ortada okunabilir genişlikte kalır.
  screenContent: {
    padding: space.lg,
    gap: space.lg,
    paddingBottom: space.xl * 2,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  demo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.warnBg,
  },
  demoText: { color: colors.warn, fontSize: font.xs, flex: 1 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
    gap: space.md,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { color: colors.textDim, fontSize: font.sm, fontWeight: '700', letterSpacing: 0.5 },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    minHeight: 48,
  },
  btnBig: { minHeight: 72, borderRadius: radius.lg },
  btnGhost: { borderWidth: 1, borderColor: colors.border },
  btnText: { fontSize: font.md, fontWeight: '700' },
  btnTextBig: { fontSize: font.lg },
  kv: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md },
  kvLabel: { color: colors.textDim, fontSize: font.sm, flexShrink: 1 },
  kvValue: {
    color: colors.text,
    fontSize: font.sm,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
    textAlign: 'right',
  },
  seg: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: space.xs,
    gap: space.xs,
    flexWrap: 'wrap',
  },
  segItem: {
    flexGrow: 1,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius.sm,
    alignItems: 'center',
  },
  segItemActive: { backgroundColor: colors.accent },
  segText: { color: colors.textDim, fontSize: font.sm, fontWeight: '600' },
  segTextActive: { color: '#fff' },
  notice: {
    flexDirection: 'row',
    gap: space.sm,
    alignItems: 'flex-start',
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  noticeText: { flex: 1, fontSize: font.sm, lineHeight: 20 },
  field: { gap: space.xs },
  fieldLabel: { color: colors.textDim, fontSize: font.sm },
  input: {
    backgroundColor: colors.surfaceAlt,
    color: colors.text,
    fontSize: font.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  inputLocked: { opacity: 0.5 },
  inputError: { borderColor: colors.err },
  fieldError: { color: colors.err, fontSize: font.xs },
});
