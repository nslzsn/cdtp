import { router, usePreventRemove } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { HoldButton } from '@/components/HoldButton';
import { PhaseIndicator } from '@/components/PhaseIndicator';
import { SimCameraView } from '@/components/SimCameraView';
import { StatusBadge } from '@/components/StatusBadge';
import { TelemetryTiles } from '@/components/TelemetryTiles';
import { Tile } from '@/components/Tile';
import { Button, DemoBanner, Notice, type IconName } from '@/components/ui';
import { fmtClock, fmtNum } from '@/core/format';
import type { Direction, MotionState } from '@/core/types';
import { tr } from '@/i18n/tr';
import { isLinkUsable, useConnection } from '@/stores/connectionStore';
import { useTest } from '@/stores/testStore';
import { colors, font, space, type Tone } from '@/theme';

const MOTION_ICON: Record<MotionState, IconName> = {
  MOVING: 'walk',
  TURNING: 'refresh',
  STATIC: 'pause',
  RECOVERING: 'pulse',
};

const MOTION_TONE: Record<MotionState, Tone> = {
  MOVING: 'neutral',
  TURNING: 'neutral',
  STATIC: 'ok',
  RECOVERING: 'warn',
};

const DIR_ICON: Record<Direction, IconName> = {
  FORWARD: 'arrow-up',
  BACKWARD: 'arrow-down',
  LEFT: 'arrow-undo',
  RIGHT: 'arrow-redo',
  NONE: 'remove',
};

const LANDSCAPE_MIN_WIDTH = 700;

export default function RunScreen() {
  useKeepAwake();
  const { width, height } = useWindowDimensions();
  const landscape = width > height && width >= LANDSCAPE_MIN_WIDTH;

  const taskId = useTest((s) => s.taskId);
  const status = useTest((s) => s.status);
  const elapsedMs = useTest((s) => s.elapsedMs);
  const frame = useTest((s) => s.frame);
  const trail = useTest((s) => s.trail);
  const motion = useTest((s) => s.motion);
  const netDistM = useTest((s) => s.netDistM);
  const netYawDeg = useTest((s) => s.netYawDeg);
  const lastResultId = useTest((s) => s.lastResultId);
  const expectedDir = useTest((s) => s.expectedDir);
  const start = useTest((s) => s.start);
  const finish = useTest((s) => s.finish);
  const link = useConnection((s) => isLinkUsable(s));

  const [leaveBlocked, setLeaveBlocked] = useState(false);
  const wasRunning = useRef(false);
  const running = status !== 'idle';

  // Test bitince (otomatik ya da manuel) sonuca geç.
  useEffect(() => {
    if (running) wasRunning.current = true;
    if (!running && wasRunning.current && lastResultId) {
      wasRunning.current = false;
      router.replace(`/result/${lastResultId}`);
    }
  }, [running, lastResultId]);

  // Test sürerken geri gidişi engelle.
  usePreventRemove(running, () => setLeaveBlocked(true));

  if (!taskId) {
    return (
      <View style={[styles.root, styles.pad]}>
        <Notice tone="warn" text={tr.run.noTask} />
        <Button label={tr.run.selectTask} onPress={() => router.replace('/tasks')} />
      </View>
    );
  }

  const boxOk = frame ? frame.boxVisible : true;

  const camera = (
    <SimCameraView
      pose={frame?.pose ?? null}
      trail={trail}
      boxVisible={boxOk}
      recording={running}
    />
  );

  const panel = (
    <View style={styles.panel}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>
          {tr.tasks.title[taskId]}
          {taskId === 'guidance' ? ` · ${tr.direction[expectedDir]}` : ''}
        </Text>
        <StatusBadge size="sm" />
      </View>

      {taskId === 'integrated' && (
        <PhaseIndicator current={running ? (frame?.phase ?? null) : null} />
      )}

      <Tile
        label={tr.tiles.time}
        icon="timer-outline"
        value={fmtClock(elapsedMs)}
        sub={running ? tr.run.autoEnd : tr.run.ready}
        big
      />

      <View style={styles.grid}>
        <Tile
          label={tr.tiles.motion}
          text
          icon={MOTION_ICON[motion.state]}
          value={running ? tr.motion[motion.state] : tr.common.none}
          tone={running ? MOTION_TONE[motion.state] : 'neutral'}
        />
        <Tile
          label={tr.tiles.direction}
          text
          icon={DIR_ICON[motion.direction]}
          value={running ? tr.direction[motion.direction] : tr.common.none}
        />
        <Tile
          label={tr.tiles.distance}
          icon="resize-outline"
          value={fmtNum(netDistM, 2)}
          unit={tr.units.m}
        />
        <Tile
          label={tr.tiles.angle}
          icon="sync-outline"
          value={fmtNum(netYawDeg, 0)}
          unit={tr.units.deg}
        />
        <Tile
          label={tr.tiles.box}
          text
          icon="cube-outline"
          value={boxOk ? tr.tiles.boxOk : tr.tiles.boxDropped}
          tone={boxOk ? 'ok' : 'err'}
        />
      </View>

      <TelemetryTiles />

      {!link && !running && <Notice tone="err" text={tr.run.notConnected} />}
      {leaveBlocked && running && <Notice tone="warn" text={tr.run.leaveBlocked} />}

      {status === 'idle' ? (
        <Button
          label={tr.run.start}
          icon="play"
          onPress={() => start(performance.now())}
          disabled={!link}
          big
        />
      ) : (
        <HoldButton
          label={tr.run.finish}
          holdingLabel={tr.run.holding}
          hint={tr.run.holdToFinish}
          icon="stop"
          onComplete={() => void finish('manual')}
        />
      )}
    </View>
  );

  if (landscape) {
    return (
      <View style={[styles.root, styles.row]}>
        <View style={styles.cameraCol}>
          <DemoBanner />
          {camera}
        </View>
        <ScrollView style={styles.sideCol} contentContainerStyle={styles.pad}>
          {panel}
        </ScrollView>
      </View>
    );
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={[styles.pad, styles.gap]}>
      <DemoBanner />
      {camera}
      {panel}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  pad: { padding: space.lg, gap: space.lg },
  gap: { gap: space.md },
  row: { flexDirection: 'row' },
  cameraCol: { flex: 3, padding: space.lg, gap: space.sm },
  sideCol: { flex: 2, minWidth: 440 },
  panel: { gap: space.md },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: space.sm,
    flexWrap: 'wrap',
  },
  title: { color: colors.text, fontSize: font.xl, fontWeight: '800', flexShrink: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
