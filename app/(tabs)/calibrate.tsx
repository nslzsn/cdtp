import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SimCameraView } from '@/components/SimCameraView';
import { Button, Card, KeyValue, Notice, NumberField, Screen } from '@/components/ui';
import { CONFIG } from '@/core/config';
import { fmtNum, shortHash } from '@/core/format';
import { parallaxFactor } from '@/core/geometry';
import { tr } from '@/i18n/tr';
import {
  activeCalibration,
  useCalibration,
  type CalibrationInput,
} from '@/stores/calibrationStore';
import { useSettings } from '@/stores/settingsStore';
import { colors, font, space } from '@/theme';

// DEMO: gerçek yeniden izdüşüm hatası Faz 6'da homografiden hesaplanacak.
const DEMO_REPROJ_ERROR_CM = 0.8;
const DEFAULT_CAM_HEIGHT_M = 1.6;
const DEFAULT_MARKER_HEIGHT_M = 0.35;
const CALIB_IDS = [10, 11, 12, 13];

export default function CalibrateScreen() {
  const finalMode = useSettings((s) => s.finalMode);
  const versions = useCalibration((s) => s.versions);
  const addVersion = useCalibration((s) => s.addVersion);
  const active = activeCalibration(versions);

  const [input, setInput] = useState<CalibrationInput>({
    rectWidthM: active?.rectWidthM ?? CONFIG.calibration.defaultRectWidthM,
    rectHeightM: active?.rectHeightM ?? CONFIG.calibration.defaultRectHeightM,
    camHeightM: active?.camHeightM ?? DEFAULT_CAM_HEIGHT_M,
    markerHeightM: active?.markerHeightM ?? DEFAULT_MARKER_HEIGHT_M,
  });
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);

  const heightsOk = input.markerHeightM < input.camHeightM;
  const reprojErr = DEMO_REPROJ_ERROR_CM;
  const reprojOk = reprojErr <= CONFIG.calibration.maxReprojErrorCm;
  const set = (k: keyof CalibrationInput) => (n: number) => {
    setSavedMsg(false);
    setInput((p) => ({ ...p, [k]: n }));
  };

  const save = async () => {
    setSaving(true);
    await addVersion(input, reprojErr);
    setSaving(false);
    setSavedMsg(true);
  };

  return (
    <Screen>
      <SimCameraView
        pose={null}
        showCalib
        showStation={false}
        label={tr.calibrate.cameraPlaceholder}
      />

      {finalMode && <Notice tone="warn" text={tr.calibrate.lockedByFinal} />}

      <Card title={tr.calibrate.detected}>
        <View style={styles.markers}>
          {CALIB_IDS.map((id) => (
            <View key={id} style={styles.marker}>
              <Text style={styles.markerText}>✓ ID {id}</Text>
            </View>
          ))}
        </View>
        <KeyValue
          label={tr.calibrate.reprojError}
          value={`${fmtNum(reprojErr, 1)} ${tr.units.cm}`}
          tone={reprojOk ? 'ok' : 'warn'}
        />
        {!reprojOk && <Notice tone="warn" text={tr.calibrate.reprojWarn} />}
      </Card>

      <Card>
        <NumberField
          label={tr.calibrate.rectWidth}
          value={input.rectWidthM}
          onChange={set('rectWidthM')}
          editable={!finalMode}
          errorText={tr.calibrate.invalidInput}
        />
        <NumberField
          label={tr.calibrate.rectHeight}
          value={input.rectHeightM}
          onChange={set('rectHeightM')}
          editable={!finalMode}
          errorText={tr.calibrate.invalidInput}
        />
        <NumberField
          label={tr.calibrate.camHeight}
          value={input.camHeightM}
          onChange={set('camHeightM')}
          editable={!finalMode}
          errorText={tr.calibrate.invalidInput}
        />
        <NumberField
          label={tr.calibrate.markerHeight}
          value={input.markerHeightM}
          onChange={set('markerHeightM')}
          editable={!finalMode}
          errorText={tr.calibrate.invalidInput}
        />
        {heightsOk ? (
          <KeyValue
            label={tr.calibrate.parallax}
            value={fmtNum(parallaxFactor(input.camHeightM, input.markerHeightM), 3)}
          />
        ) : (
          <Notice tone="err" text={tr.calibrate.markerHeightTooBig} />
        )}
        <Button
          label={tr.calibrate.save}
          icon="save-outline"
          onPress={save}
          disabled={finalMode || saving || !heightsOk}
          big
        />
        {savedMsg && <Notice tone="ok" text={tr.calibrate.saved} />}
      </Card>

      <Card title={tr.calibrate.versions}>
        <Text style={styles.note}>{tr.calibrate.appendOnlyNote}</Text>
        {versions.length === 0 ? (
          <Text style={styles.note}>{tr.calibrate.noVersions}</Text>
        ) : (
          [...versions].reverse().map((v) => (
            <View key={v.version} style={styles.version}>
              <Text style={styles.versionTitle}>
                {tr.calibrate.version(v.version)}
                {v === active ? ` · ${tr.calibrate.active}` : ''}
              </Text>
              <Text style={styles.note}>
                {new Date(v.createdAtIso).toLocaleString('tr-TR')} · {fmtNum(v.rectWidthM, 2)}×
                {fmtNum(v.rectHeightM, 2)} m · {fmtNum(v.reprojErrorCm, 1)} cm
              </Text>
              <Text style={styles.hash}>{shortHash(v.hash)}</Text>
            </View>
          ))
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  markers: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  marker: {
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: 999,
    backgroundColor: colors.okBg,
  },
  markerText: { color: colors.ok, fontWeight: '700', fontSize: font.sm },
  note: { color: colors.textDim, fontSize: font.xs },
  version: {
    gap: 2,
    paddingVertical: space.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  versionTitle: { color: colors.text, fontSize: font.md, fontWeight: '700' },
  hash: { color: colors.textDim, fontFamily: 'monospace', fontSize: font.xs },
});
