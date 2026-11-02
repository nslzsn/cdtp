import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';

import { CONFIG } from '@/core/config';
import { colors, font, radius, space } from '@/theme';

import type { IconName } from './ui';

/** Yanlışlıkla basmayı önlemek için basılı tutunca dolan buton. */
export function HoldButton({
  label,
  holdingLabel,
  hint,
  onComplete,
  color = colors.err,
  icon,
  durationMs = CONFIG.ui.longPressMs,
}: {
  label: string;
  holdingLabel: string;
  hint?: string;
  onComplete: () => void;
  color?: string;
  icon?: IconName;
  durationMs?: number;
}) {
  const [progress] = useState(() => new Animated.Value(0));
  const [holding, setHolding] = useState(false);

  const begin = () => {
    setHolding(true);
    Animated.timing(progress, {
      toValue: 1,
      duration: durationMs,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start(({ finished }) => {
      setHolding(false);
      progress.setValue(0);
      if (finished) onComplete();
    });
  };

  const cancel = () => {
    progress.stopAnimation();
    progress.setValue(0);
    setHolding(false);
  };

  const widthPct = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityHint={hint}
        onPressIn={begin}
        onPressOut={cancel}
        style={[styles.btn, { borderColor: color }]}
      >
        <Animated.View style={[styles.fill, { width: widthPct, backgroundColor: color }]} />
        {icon && <Ionicons name={icon} size={26} color="#fff" />}
        <Text style={styles.text}>{holding ? holdingLabel : label}</Text>
      </Pressable>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  btn: {
    minHeight: 72,
    borderRadius: radius.lg,
    borderWidth: 2,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    backgroundColor: colors.errBg,
  },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  text: { color: '#fff', fontSize: font.lg, fontWeight: '800' },
  hint: { color: colors.textDim, fontSize: font.xs, textAlign: 'center' },
});
