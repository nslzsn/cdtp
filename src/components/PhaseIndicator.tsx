import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import type { IntegratedPhase } from '@/core/types';
import { tr } from '@/i18n/tr';
import { colors, font, radius, space } from '@/theme';

const ORDER: IntegratedPhase[] = ['WAIT_5S', 'CARRY', 'AT_TARGET_5S', 'APPROACH', 'CHARGE'];

/** Bütünleşik görevde aktif faz göstergesi. */
export function PhaseIndicator({ current }: { current: IntegratedPhase | null }) {
  const idx = current ? ORDER.indexOf(current) : -1;
  return (
    <View
      style={styles.row}
      accessibilityLabel={`${tr.run.activePhase}: ${current ? tr.phase[current] : '—'}`}
    >
      {ORDER.map((p, i) => {
        const done = i < idx;
        const active = i === idx;
        return (
          <View key={p} style={[styles.step, active && styles.active, done && styles.done]}>
            <Ionicons
              name={done ? 'checkmark-circle' : active ? 'radio-button-on' : 'ellipse-outline'}
              size={16}
              color={done ? colors.ok : active ? colors.accent : colors.textDim}
            />
            <Text style={[styles.text, active && styles.textActive]} numberOfLines={1}>
              {tr.phase[p]}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingVertical: space.xs,
    paddingHorizontal: space.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  active: { borderColor: colors.accent, backgroundColor: '#13263B' },
  done: { borderColor: colors.okBg },
  text: { color: colors.textDim, fontSize: font.xs, fontWeight: '600' },
  textActive: { color: colors.text },
});
