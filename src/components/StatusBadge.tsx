import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { fmtNum } from '@/core/format';
import type { ConnState } from '@/core/types';
import { tr } from '@/i18n/tr';
import { useConnection } from '@/stores/connectionStore';
import { font, radius, space, toneBg, toneColor, type Tone } from '@/theme';

import type { IconName } from './ui';

export function connTone(state: ConnState): Tone {
  switch (state) {
    case 'CONNECTED':
      return 'ok';
    case 'DEGRADED':
    case 'CONNECTING':
      return 'warn';
    case 'LOST':
      return 'err';
    default:
      return 'neutral';
  }
}

const ICON: Record<ConnState, IconName> = {
  DISCONNECTED: 'ellipse-outline',
  CONNECTING: 'sync',
  CONNECTED: 'checkmark-circle',
  DEGRADED: 'warning',
  LOST: 'close-circle',
};

/** "● Bağlı · 1,0 Hz" rozeti. Renk + ikon + metin (yalnız renge bağlı değil). */
export function StatusBadge({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const state = useConnection((s) => s.state);
  const hz = useConnection((s) => s.metrics.hz);
  const tone = connTone(state);
  const showHz = state === 'CONNECTED' || state === 'DEGRADED';
  const fs = size === 'lg' ? font.xl : size === 'sm' ? font.sm : font.md;
  return (
    <View
      accessibilityRole="text"
      style={[
        styles.badge,
        size === 'lg' && styles.badgeLg,
        { backgroundColor: toneBg(tone), borderColor: toneColor(tone) },
      ]}
    >
      <Ionicons name={ICON[state]} size={fs + 2} color={toneColor(tone)} />
      <Text style={[styles.text, { fontSize: fs, color: toneColor(tone) }]}>
        {tr.connState[state]}
        {showHz ? ` · ${fmtNum(hz, 1)} ${tr.units.hz}` : ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.xs,
    paddingHorizontal: space.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  badgeLg: {
    paddingVertical: space.md,
    paddingHorizontal: space.xl,
    alignSelf: 'stretch',
    justifyContent: 'center',
  },
  text: { fontWeight: '800', fontVariant: ['tabular-nums'] },
});
