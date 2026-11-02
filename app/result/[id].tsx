import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { CriteriaTable } from '@/components/CriteriaTable';
import { SimCameraView } from '@/components/SimCameraView';
import { Sparkline } from '@/components/Sparkline';
import { Button, Card, KeyValue, Notice, Screen } from '@/components/ui';
import { fmtNum, fmtSeconds } from '@/core/format';
import { tr } from '@/i18n/tr';
import { useHistory } from '@/stores/historyStore';
import { colors, font, radius, space } from '@/theme';

const QR_SIZE = 160;

export default function ResultScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const rec = useHistory((s) => s.records.find((r) => r.id === id));

  if (!rec) {
    return (
      <Screen>
        <Notice tone="err" text={tr.result.notFound} />
      </Screen>
    );
  }

  const pass = rec.decision.result === 'PASS';
  const tone = pass ? colors.ok : colors.err;
  const c = rec.connection;

  return (
    <Screen>
      <View
        style={[
          styles.banner,
          { borderColor: tone, backgroundColor: pass ? colors.okBg : colors.errBg },
        ]}
      >
        <Ionicons name={pass ? 'checkmark-circle' : 'close-circle'} size={64} color={tone} />
        <Text style={[styles.bannerText, { color: tone }]}>
          {pass ? tr.result.pass : tr.result.fail}
        </Text>
        <Text style={styles.bannerSub}>
          {tr.tasks.title[rec.taskId]}
          {rec.expectedDir ? ` · ${tr.direction[rec.expectedDir]}` : ''}
        </Text>
      </View>

      <Card title={tr.result.reasons}>
        {rec.decision.reasons.length === 0 ? (
          <Text style={styles.reason}>✓ {tr.result.allCriteriaMet}</Text>
        ) : (
          rec.decision.reasons.map((r) => (
            <View key={r} style={styles.reasonRow}>
              <Ionicons name="alert-circle" size={20} color={colors.err} />
              <Text style={styles.reason}>{r}</Text>
            </View>
          ))
        )}
      </Card>

      <Card title={tr.result.criteria}>
        <CriteriaTable rows={rec.decision.criteria} />
      </Card>

      <Card title={tr.result.details}>
        <KeyValue label={tr.result.task} value={tr.tasks.title[rec.taskId]} />
        <KeyValue
          label={tr.result.startedAt}
          value={new Date(rec.startedAtIso).toLocaleString('tr-TR')}
        />
        <KeyValue label={tr.result.duration} value={fmtSeconds(rec.durationMs)} />
        <KeyValue label={tr.result.endReason} value={tr.result.endReasonLabel[rec.endReason]} />
        <KeyValue
          label={tr.result.finalMode}
          value={rec.finalMode ? tr.settings.finalOn : tr.settings.finalOff}
        />
        <KeyValue label={tr.connect.hz} value={`${fmtNum(c.hz, 2)} ${tr.units.hz}`} />
        <KeyValue label={tr.connect.maxGap} value={`${fmtNum(c.maxGapMs, 0)} ${tr.units.ms}`} />
        <KeyValue label={tr.connect.drops} value={String(c.dropCount)} />
        <KeyValue
          label={tr.connect.violations}
          value={String(c.ruleViolations)}
          tone={c.ruleViolations > 0 ? 'err' : 'ok'}
        />
      </Card>

      <Card title={tr.result.path}>
        <SimCameraView pose={null} trail={rec.trail} label={tr.result.path} />
      </Card>

      <Card title={tr.result.tiltChart}>
        <Sparkline values={rec.tilt} height={80} />
      </Card>

      <Card title={tr.result.lastHash}>
        <View style={styles.qrWrap}>
          <View style={styles.qrBg}>
            <QRCode value={rec.lastHash} size={QR_SIZE} />
          </View>
        </View>
        <Text style={styles.hash} selectable>
          {rec.lastHash}
        </Text>
        <Text style={styles.note}>{tr.result.demoHashNote}</Text>
      </Card>

      <Card title={tr.result.share}>
        <View style={styles.shareRow}>
          <Button
            label={tr.result.sharePdf}
            icon="document-outline"
            variant="secondary"
            onPress={() => {}}
            disabled
          />
          <Button
            label={tr.result.shareJson}
            icon="code-slash-outline"
            variant="secondary"
            onPress={() => {}}
            disabled
          />
          <Button
            label={tr.result.shareVideo}
            icon="videocam-outline"
            variant="secondary"
            onPress={() => {}}
            disabled
          />
        </View>
        <Text style={styles.note}>{tr.common.comingLater}</Text>
      </Card>

      <Notice tone="neutral" text={tr.result.readonlyNote} />

      <View style={styles.shareRow}>
        <Button label={tr.result.newTest} icon="add" onPress={() => router.replace('/tasks')} />
        <Button
          label={tr.result.toHistory}
          icon="time"
          variant="secondary"
          onPress={() => router.replace('/history')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  banner: {
    alignItems: 'center',
    gap: space.xs,
    paddingVertical: space.xl,
    borderRadius: radius.lg,
    borderWidth: 2,
  },
  bannerText: { fontSize: font.huge, fontWeight: '900', letterSpacing: 2 },
  bannerSub: { color: colors.text, fontSize: font.lg, fontWeight: '600' },
  reasonRow: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
  reason: { color: colors.text, fontSize: font.md, flex: 1 },
  qrWrap: { alignItems: 'center' },
  qrBg: { backgroundColor: '#fff', padding: space.md, borderRadius: radius.md },
  hash: { color: colors.textDim, fontFamily: 'monospace', fontSize: font.xs, textAlign: 'center' },
  note: { color: colors.textDim, fontSize: font.xs },
  shareRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
