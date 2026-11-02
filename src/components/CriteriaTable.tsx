import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import type { CriterionRow } from '@/core/types';
import { tr } from '@/i18n/tr';
import { colors, font, space } from '@/theme';

export function CriteriaTable({ rows }: { rows: readonly CriterionRow[] }) {
  return (
    <View style={styles.table}>
      <View style={[styles.row, styles.head]}>
        <Text style={[styles.cell, styles.c1, styles.headText]}>{tr.result.colCriterion}</Text>
        <Text style={[styles.cell, styles.c2, styles.headText]}>{tr.result.colExpected}</Text>
        <Text style={[styles.cell, styles.c2, styles.headText]}>{tr.result.colMeasured}</Text>
        <View style={styles.c3} />
      </View>
      {rows.map((r) => (
        <View key={r.key} style={styles.row}>
          <Text style={[styles.cell, styles.c1]}>{tr.result.criterionLabel[r.key] ?? r.key}</Text>
          <Text style={[styles.cell, styles.c2, styles.dim]}>{r.expected}</Text>
          <Text style={[styles.cell, styles.c2, { color: r.ok ? colors.text : colors.err }]}>
            {r.measured}
          </Text>
          <View style={styles.c3}>
            <Ionicons
              name={r.ok ? 'checkmark-circle' : 'close-circle'}
              size={22}
              color={r.ok ? colors.ok : colors.err}
              accessibilityLabel={r.ok ? tr.result.pass : tr.result.fail}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  table: { gap: 0 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: space.sm,
  },
  head: { paddingTop: 0 },
  headText: { color: colors.textDim, fontSize: font.xs, fontWeight: '700' },
  cell: { color: colors.text, fontSize: font.sm, fontVariant: ['tabular-nums'] },
  dim: { color: colors.textDim },
  c1: { flex: 1.3 },
  c2: { flex: 1 },
  c3: { width: 26, alignItems: 'flex-end' },
});
