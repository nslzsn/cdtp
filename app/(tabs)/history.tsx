import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Segmented, Screen } from '@/components/ui';
import { fmtSeconds, shortHash } from '@/core/format';
import { tr } from '@/i18n/tr';
import { useHistory, type TestRecord } from '@/stores/historyStore';
import { colors, font, radius, space } from '@/theme';

type Filter = 'all' | 'pass' | 'fail';

function VerifyBadge({ id }: { id: string }) {
  const status = useHistory((s) => s.verify[id]);
  const runVerify = useHistory((s) => s.runVerify);
  if (!status) {
    return (
      <Button
        label={tr.history.verify}
        icon="shield-checkmark-outline"
        variant="ghost"
        onPress={() => void runVerify(id)}
      />
    );
  }
  if (status === 'verifying') return <Text style={styles.dim}>{tr.history.verifying}</Text>;
  const ok = status === 'verified';
  return (
    <View style={styles.verify}>
      <Ionicons
        name={ok ? 'shield-checkmark' : 'warning'}
        size={20}
        color={ok ? colors.ok : colors.err}
      />
      <Text style={[styles.verifyText, { color: ok ? colors.ok : colors.err }]}>
        {ok ? tr.history.verified : tr.history.corrupted}
      </Text>
    </View>
  );
}

function Row({ rec }: { rec: TestRecord }) {
  const pass = rec.decision.result === 'PASS';
  const tone = pass ? colors.ok : colors.err;
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push(`/result/${rec.id}`)}
        style={styles.rowMain}
      >
        <View style={[styles.pill, { borderColor: tone }]}>
          <Ionicons name={pass ? 'checkmark' : 'close'} size={16} color={tone} />
          <Text style={[styles.pillText, { color: tone }]}>
            {pass ? tr.result.pass : tr.result.fail}
          </Text>
        </View>
        <View style={styles.rowBody}>
          <Text style={styles.rowTitle}>{tr.tasks.title[rec.taskId]}</Text>
          <Text style={styles.dim}>
            {new Date(rec.startedAtIso).toLocaleString('tr-TR')} · {fmtSeconds(rec.durationMs)}
          </Text>
          <Text style={styles.hash}>{shortHash(rec.lastHash)}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textDim} />
      </Pressable>
      <VerifyBadge id={rec.id} />
    </View>
  );
}

export default function HistoryScreen() {
  const records = useHistory((s) => s.records);
  const [filter, setFilter] = useState<Filter>('all');
  const shown = records.filter(
    (r) =>
      filter === 'all' ||
      (filter === 'pass' ? r.decision.result === 'PASS' : r.decision.result === 'FAIL'),
  );

  return (
    <Screen>
      <Segmented
        options={[
          { key: 'all', label: `${tr.history.filterAll} (${records.length})` },
          { key: 'pass', label: tr.history.filterPass },
          { key: 'fail', label: tr.history.filterFail },
        ]}
        value={filter}
        onChange={setFilter}
      />
      <Card>
        {shown.length === 0 ? (
          <Text style={styles.empty}>{tr.history.empty}</Text>
        ) : (
          shown.map((r) => <Row key={r.id} rec={r} />)
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: space.sm,
    paddingVertical: space.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowMain: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  rowBody: { flex: 1, gap: 2 },
  rowTitle: { color: colors.text, fontSize: font.md, fontWeight: '700' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    minWidth: 82,
  },
  pillText: { fontWeight: '800', fontSize: font.sm },
  dim: { color: colors.textDim, fontSize: font.xs },
  hash: { color: colors.textDim, fontFamily: 'monospace', fontSize: font.xs },
  verify: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  verifyText: { fontWeight: '700', fontSize: font.sm },
  empty: {
    color: colors.textDim,
    fontSize: font.md,
    textAlign: 'center',
    paddingVertical: space.xl,
  },
});
