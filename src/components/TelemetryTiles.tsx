import { StyleSheet, View } from 'react-native';

import { CONFIG } from '@/core/config';
import { fmtNum, socFromVbat } from '@/core/format';
import { tr } from '@/i18n/tr';
import { useConnection } from '@/stores/connectionStore';
import { colors, space } from '@/theme';

import { Sparkline } from './Sparkline';
import { Tile } from './Tile';

/** Robottan 1 Hz gelen şarj, eğim ve batarya kutucukları. */
export function TelemetryTiles({ showExtra = false }: { showExtra?: boolean }) {
  const tel = useConnection((s) => s.lastTel);
  const tilt = useConnection((s) => s.tiltHistory);
  const none = tr.common.none;

  const soc = tel ? (tel.soc ?? socFromVbat(tel.vbat)) : null;
  const tiltAbs = tel ? Math.abs(tel.tilt_deg) : 0;
  const tiltTone = !tel ? 'neutral' : tiltAbs > CONFIG.motion.recoverTiltDeg ? 'warn' : 'ok';

  return (
    <View style={styles.grid}>
      <Tile
        label={tr.tiles.charge}
        text
        icon="flash"
        value={tel ? (tel.chg ? tr.tiles.charging : tr.tiles.notCharging) : none}
        tone={tel?.chg ? 'ok' : 'neutral'}
        sub={tel ? (tel.dock ? tr.tiles.docked : tr.tiles.notDocked) : undefined}
      />
      <Tile
        label={tr.tiles.tilt}
        icon="speedometer-outline"
        value={tel ? fmtNum(tel.tilt_deg, 1) : none}
        unit={tel ? tr.units.deg : undefined}
        tone={tiltTone}
      >
        <Sparkline values={tilt.map((p) => p.tiltDeg)} color={colors.accent} />
      </Tile>
      <Tile
        label={tr.tiles.battery}
        icon="battery-half"
        value={soc !== null ? `${tr.units.pct}${soc}` : none}
        tone={soc === null ? 'neutral' : soc < CONFIG.battery.lowSocPct ? 'err' : 'ok'}
        sub={tel ? `${fmtNum(tel.vbat, 2)} ${tr.units.v}` : undefined}
      />
      {showExtra && (
        <>
          <Tile
            label={tr.tiles.mode}
            text
            icon="hardware-chip-outline"
            value={tel?.mode ? tr.robotMode[tel.mode] : none}
          />
          <Tile
            label={tr.tiles.cmd}
            text
            icon="hand-left-outline"
            value={tel?.cmd ? tr.gloveCmd[tel.cmd] : none}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
