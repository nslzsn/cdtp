import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Segmented, Screen, type IconName } from '@/components/ui';
import type { TaskId } from '@/core/types';
import { tr } from '@/i18n/tr';
import { activeCalibration, useCalibration } from '@/stores/calibrationStore';
import { isLinkUsable, useConnection } from '@/stores/connectionStore';
import { useTest } from '@/stores/testStore';
import { colors, font, radius, space } from '@/theme';

const OFFICIAL: { id: TaskId; icon: IconName }[] = [
  { id: 'static', icon: 'pause-circle-outline' },
  { id: 'guidance', icon: 'navigate-outline' },
  { id: 'charging', icon: 'battery-charging-outline' },
  { id: 'integrated', icon: 'git-merge-outline' },
];

type PreKey = keyof typeof tr.tasks.pre;

function TaskCard({ id, icon, helper }: { id: TaskId; icon: IconName; helper?: boolean }) {
  const selected = useTest((s) => s.taskId === id);
  const select = useTest((s) => s.selectTask);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={() => select(id)}
      style={[styles.task, selected && styles.taskSelected]}
    >
      <Ionicons name={icon} size={32} color={selected ? colors.accent : colors.textDim} />
      <View style={styles.taskBody}>
        <View style={styles.taskTitleRow}>
          <Text style={styles.taskTitle}>{tr.tasks.title[id]}</Text>
          <Text style={styles.tag}>
            {helper ? tr.tasks.helperTag : tr.tasks.module(tr.tasks.moduleLetter[id])}
          </Text>
        </View>
        <Text style={styles.taskDesc}>{tr.tasks.criterion[id]}</Text>
      </View>
      <Ionicons
        name={selected ? 'radio-button-on' : 'radio-button-off'}
        size={24}
        color={selected ? colors.accent : colors.textDim}
      />
    </Pressable>
  );
}

export default function TasksScreen() {
  const taskId = useTest((s) => s.taskId);
  const expectedDir = useTest((s) => s.expectedDir);
  const setExpectedDir = useTest((s) => s.setExpectedDir);
  const link = useConnection((s) => isLinkUsable(s));
  const calibrated = useCalibration((s) => activeCalibration(s.versions) !== null);
  // DEMO: marker görünürlüğü Faz 6'da kameradan gelecek; şimdilik bağlıysa görünür kabul edilir.
  const markersVisible = link;

  const pre: Record<PreKey, boolean> = {
    connected: link,
    calibrated,
    robotVisible: markersVisible,
    boxVisible: markersVisible,
  };
  const allOk = Object.values(pre).every(Boolean);

  return (
    <Screen>
      <Card title={tr.tasks.official}>
        {OFFICIAL.map((t) => (
          <TaskCard key={t.id} id={t.id} icon={t.icon} />
        ))}
      </Card>

      <Card title={tr.tasks.helper}>
        <TaskCard id="glove" icon="hand-left-outline" helper />
      </Card>

      {taskId === 'guidance' && (
        <Card title={tr.tasks.expectedDir}>
          <Segmented
            options={[
              { key: 'FORWARD', label: tr.direction.FORWARD },
              { key: 'BACKWARD', label: tr.direction.BACKWARD },
            ]}
            value={expectedDir}
            onChange={setExpectedDir}
          />
        </Card>
      )}

      <Card title={tr.tasks.preconditions}>
        {(Object.keys(pre) as PreKey[]).map((k) => (
          <View key={k} style={styles.pre}>
            <Ionicons
              name={pre[k] ? 'checkmark-circle' : 'close-circle'}
              size={22}
              color={pre[k] ? colors.ok : colors.err}
            />
            <View style={styles.preBody}>
              <Text style={styles.preText}>{tr.tasks.pre[k]}</Text>
              {!pre[k] && <Text style={styles.preFix}>→ {tr.tasks.preFix[k]}</Text>}
            </View>
          </View>
        ))}
      </Card>

      <Button
        label={allOk ? tr.tasks.goToTest : tr.tasks.preconditionsMissing}
        icon="play"
        onPress={() => router.push('/run')}
        disabled={!allOk || taskId === null}
        big
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  task: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  },
  taskSelected: { borderColor: colors.accent, backgroundColor: '#13263B' },
  taskBody: { flex: 1, gap: 2 },
  taskTitleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
  taskTitle: { color: colors.text, fontSize: font.lg, fontWeight: '800' },
  tag: {
    color: colors.textDim,
    fontSize: font.xs,
    fontWeight: '700',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: space.xs,
  },
  taskDesc: { color: colors.textDim, fontSize: font.sm },
  pre: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
  preBody: { flex: 1 },
  preText: { color: colors.text, fontSize: font.md },
  preFix: { color: colors.textDim, fontSize: font.sm },
});
