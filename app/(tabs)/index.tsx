import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { connectDemo, disconnectDemo } from '@/adapters/demo/demoRobot';
import { StatusBadge } from '@/components/StatusBadge';
import { TelemetryTiles } from '@/components/TelemetryTiles';
import { Button, Card, KeyValue, Notice, Screen } from '@/components/ui';
import { CONFIG } from '@/core/config';
import { fmtNum } from '@/core/format';
import { tr } from '@/i18n/tr';
import { useConnection } from '@/stores/connectionStore';
import { useSettings } from '@/stores/settingsStore';
import { colors, font, space } from '@/theme';

const ms = (v: number) => `${fmtNum(v, 0)} ${tr.units.ms}`;

export default function ConnectScreen() {
  const robot = useSettings((s) => s.robot);
  const state = useConnection((s) => s.state);
  const confirmed = useConnection((s) => s.confirmed);
  const info = useConnection((s) => s.info);
  const m = useConnection((s) => s.metrics);
  const confirm = useConnection((s) => s.confirm);

  const online = state === 'CONNECTED' || state === 'DEGRADED' || state === 'LOST';
  const url = `ws://${robot.host}:${robot.port}${robot.path}`;

  return (
    <Screen>
      <StatusBadge size="lg" />

      <Card title={tr.connect.title}>
        <KeyValue label={tr.connect.ssid} value={robot.ssid} />
        <KeyValue label={tr.connect.address} value={url} />
        {state === 'DISCONNECTED' ? (
          <View style={styles.actions}>
            <Button label={tr.connect.connectBtn} icon="wifi" onPress={connectDemo} big />
            <Button
              label={tr.connect.mockShortcut}
              icon="desktop-outline"
              variant="secondary"
              onPress={connectDemo}
            />
          </View>
        ) : state === 'CONNECTING' ? (
          <Text style={styles.dim}>{tr.connect.searching}</Text>
        ) : (
          <Button
            label={tr.connect.disconnectBtn}
            icon="close"
            variant="ghost"
            onPress={disconnectDemo}
          />
        )}
      </Card>

      {online && info && (
        <Card title={tr.connect.robotFound}>
          <KeyValue label={tr.connect.robotId} value={info.robotId} />
          <KeyValue label={tr.connect.firmware} value={info.fw} />
          {confirmed ? (
            <Notice tone="ok" text={tr.connect.confirmed} />
          ) : (
            <>
              <Text style={styles.prompt}>{tr.connect.confirmPrompt}</Text>
              <Button
                label={tr.connect.confirmBtn}
                icon="checkmark-done"
                onPress={() => {
                  confirm();
                  router.push('/tasks');
                }}
                big
              />
            </>
          )}
        </Card>
      )}

      {state === 'DEGRADED' && <Notice tone="warn" text={tr.connect.degradedHint} />}
      {state === 'LOST' && <Notice tone="err" text={tr.connect.lostHint} />}

      {online && (
        <Card title={tr.connect.liveTitle}>
          <TelemetryTiles showExtra />
        </Card>
      )}

      <Card title={tr.connect.metricsTitle}>
        <KeyValue
          label={tr.connect.hz}
          value={`${fmtNum(m.hz, 2)} ${tr.units.hz}`}
          tone={online ? (m.hz >= CONFIG.connection.expectedHz * 0.9 ? 'ok' : 'warn') : undefined}
        />
        <KeyValue
          label={tr.connect.age}
          value={online ? ms(m.lastPacketAgeMs) : tr.common.none}
          tone={
            !online
              ? undefined
              : m.lastPacketAgeMs > CONFIG.connection.lostAfterMs
                ? 'err'
                : m.lastPacketAgeMs > CONFIG.connection.degradedAfterMs
                  ? 'warn'
                  : 'ok'
          }
        />
        <KeyValue
          label={tr.connect.maxGap}
          value={ms(m.maxGapMs)}
          tone={m.maxGapMs > CONFIG.connection.lostAfterMs ? 'err' : undefined}
        />
        <KeyValue label={tr.connect.lostPackets} value={String(m.lostPackets)} />
        <KeyValue label={tr.connect.rtt} value={m.rttMs === null ? tr.common.none : ms(m.rttMs)} />
        <KeyValue label={tr.connect.drops} value={String(m.dropCount)} />
        <KeyValue
          label={tr.connect.violations}
          value={String(m.ruleViolations)}
          tone={m.ruleViolations > 0 ? 'err' : undefined}
        />
      </Card>

      <Notice tone="neutral" text={tr.connect.noMotionCommands} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: space.sm },
  dim: { color: colors.textDim, fontSize: font.md },
  prompt: { color: colors.text, fontSize: font.md, lineHeight: 24 },
});
