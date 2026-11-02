import Constants from 'expo-constants';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  Button,
  Card,
  KeyValue,
  Notice,
  NumberField,
  Segmented,
  Screen,
  TextField,
} from '@/components/ui';
import type { EditableThresholds } from '@/core/config';
import { tr, type DemoFault } from '@/i18n/tr';
import { useSettings } from '@/stores/settingsStore';
import { colors, font, radius, space } from '@/theme';

const DEMO_FAULTS = Object.keys(tr.settings.demoFault) as DemoFault[];
const THRESHOLD_KEYS = Object.keys(tr.settings.threshold) as (keyof EditableThresholds)[];

export default function SettingsScreen() {
  const s = useSettings();
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  // Sıfırlamada alanların yeniden oluşturulması için.
  const [thresholdsKey, setThresholdsKey] = useState(0);

  const toggleFinal = () => {
    const err = s.finalMode ? s.disableFinal(pin) : s.enableFinal(pin);
    setPinError(err ? tr.settings[err] : null);
    if (!err) setPin('');
  };

  return (
    <Screen>
      <Card title={tr.settings.robotSection}>
        <TextField
          label={tr.settings.ssid}
          value={s.robot.ssid}
          onChange={(v) => s.setRobot({ ssid: v })}
        />
        <TextField
          label={tr.settings.host}
          value={s.robot.host}
          onChange={(v) => s.setRobot({ host: v })}
        />
        <View style={styles.row2}>
          <View style={styles.flex}>
            <TextField
              label={tr.settings.port}
              value={s.robot.port}
              onChange={(v) => s.setRobot({ port: v })}
              numeric
            />
          </View>
          <View style={styles.flex}>
            <TextField
              label={tr.settings.path}
              value={s.robot.path}
              onChange={(v) => s.setRobot({ path: v })}
            />
          </View>
        </View>
      </Card>

      <Card title={tr.settings.finalSection}>
        <View style={[styles.finalBadge, s.finalMode ? styles.finalOn : styles.finalOff]}>
          <Text style={[styles.finalText, { color: s.finalMode ? colors.err : colors.textDim }]}>
            🔒 {tr.settings.finalSection}:{' '}
            {s.finalMode ? tr.settings.finalOn : tr.settings.finalOff}
          </Text>
        </View>
        <Text style={styles.dim}>{tr.settings.finalDesc}</Text>
        <TextField label={tr.settings.pin} value={pin} onChange={setPin} secure numeric />
        {pinError && <Notice tone="err" text={pinError} />}
        <Button
          label={s.finalMode ? tr.settings.disableFinal : tr.settings.enableFinal}
          icon={s.finalMode ? 'lock-open-outline' : 'lock-closed-outline'}
          variant={s.finalMode ? 'secondary' : 'danger'}
          onPress={toggleFinal}
        />
        {s.finalLog.length > 0 && (
          <View style={styles.log}>
            <Text style={styles.dim}>{tr.settings.finalLog}</Text>
            {s.finalLog.map((e) => (
              <KeyValue
                key={e.atIso}
                label={new Date(e.atIso).toLocaleString('tr-TR')}
                value={e.on ? tr.settings.finalLogOn : tr.settings.finalLogOff}
                tone={e.on ? 'err' : 'neutral'}
              />
            ))}
          </View>
        )}
      </Card>

      <Card title={tr.settings.thresholdsSection}>
        {s.finalMode && <Notice tone="warn" text={tr.settings.thresholdsLocked} />}
        <View key={thresholdsKey} style={styles.thresholds}>
          {THRESHOLD_KEYS.map((k) => (
            <NumberField
              key={k}
              label={tr.settings.threshold[k]}
              value={s.thresholds[k]}
              onChange={(n) => s.setThreshold(k, n)}
              editable={!s.finalMode}
              errorText={tr.calibrate.invalidInput}
            />
          ))}
        </View>
        <Button
          label={tr.settings.resetThresholds}
          icon="refresh"
          variant="ghost"
          disabled={s.finalMode}
          onPress={() => {
            s.resetThresholds();
            setThresholdsKey((n) => n + 1);
          }}
        />
      </Card>

      <Card title={tr.settings.demoSection}>
        <Text style={styles.dim}>{tr.settings.demoDesc}</Text>
        <Segmented
          options={DEMO_FAULTS.map((f) => ({ key: f, label: tr.settings.demoFault[f] }))}
          value={s.demoFault}
          onChange={s.setDemoFault}
        />
      </Card>

      <Card title={tr.settings.diagSection}>
        <KeyValue label={tr.settings.diagFps} value={tr.common.none} />
        <KeyValue label={tr.settings.diagProcess} value={tr.common.none} />
        <Text style={styles.dim}>{tr.settings.diagCameraOff}</Text>
        <KeyValue
          label={tr.settings.appVersion}
          value={Constants.expoConfig?.version ?? tr.common.none}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row2: { flexDirection: 'row', gap: space.md },
  flex: { flex: 1 },
  dim: { color: colors.textDim, fontSize: font.sm },
  finalBadge: { padding: space.md, borderRadius: radius.md, borderWidth: 1, alignItems: 'center' },
  finalOn: { borderColor: colors.err, backgroundColor: colors.errBg },
  finalOff: { borderColor: colors.border, backgroundColor: colors.surfaceAlt },
  finalText: { fontSize: font.lg, fontWeight: '800' },
  log: { gap: space.xs },
  thresholds: { gap: space.md },
});
