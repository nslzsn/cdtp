import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, font, radius, space, toneColor, type Tone } from '@/theme';

import type { IconName } from './ui';

export function Tile({
  label,
  value,
  unit,
  sub,
  tone = 'neutral',
  icon,
  big,
  text,
  children,
}: {
  label: string;
  value: string;
  unit?: string;
  sub?: string;
  tone?: Tone;
  icon?: IconName;
  big?: boolean;
  /** Değer sayı değil kelimeyse (ör. "Hareket ediyor") daha küçük yazılır, kesilmez. */
  text?: boolean;
  children?: ReactNode;
}) {
  const valueColor = tone === 'neutral' ? colors.text : toneColor(tone);
  return (
    <View
      style={[
        styles.tile,
        big && styles.tileBig,
        tone !== 'neutral' && { borderColor: toneColor(tone) },
      ]}
    >
      <View style={styles.header}>
        {icon && <Ionicons name={icon} size={16} color={colors.textDim} />}
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
      </View>
      <Text
        style={[
          styles.value,
          big && styles.valueBig,
          text && styles.valueText,
          { color: valueColor },
        ]}
        numberOfLines={text ? 2 : 1}
        adjustsFontSizeToFit
      >
        {value}
        {unit ? <Text style={styles.unit}> {unit}</Text> : null}
      </Text>
      {sub ? (
        <Text style={styles.sub} numberOfLines={1}>
          {sub}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flexGrow: 1,
    flexBasis: 150,
    minWidth: 140,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.md,
    gap: space.xs,
  },
  // Büyük kutucuk satır ızgarası dışında, sütun içinde kullanılır; dikeyde büyümemeli.
  tileBig: { flexGrow: 0, flexBasis: 'auto', minWidth: 0 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  label: {
    color: colors.textDim,
    fontSize: font.xs,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  value: { fontSize: font.xl, fontWeight: '800', fontVariant: ['tabular-nums'] },
  valueBig: { fontSize: font.timer },
  valueText: { fontSize: font.lg },
  unit: { fontSize: font.md, color: colors.textDim, fontWeight: '600' },
  sub: { color: colors.textDim, fontSize: font.xs },
});
