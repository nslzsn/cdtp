import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Line, Polyline } from 'react-native-svg';

import { colors } from '@/theme';

/** Hafif, elle yazılmış sparkline. Sıfır çizgisi kesikli gösterilir. */
export function Sparkline({
  values,
  height = 36,
  color = colors.accent,
  minRange = 4,
}: {
  values: readonly number[];
  height?: number;
  color?: string;
  /** Düz veride grafiğin aşırı büyütülmesini engelleyen en küçük dikey aralık. */
  minRange?: number;
}) {
  const [width, setWidth] = useState(0);
  const lo = Math.min(0, ...values);
  const hi = Math.max(0, ...values);
  const mid = (lo + hi) / 2;
  const range = Math.max(hi - lo, minRange);
  const yOf = (v: number) => height - ((v - (mid - range / 2)) / range) * height;
  const step = values.length > 1 ? width / (values.length - 1) : 0;
  const points = values.map((v, i) => `${(i * step).toFixed(1)},${yOf(v).toFixed(1)}`).join(' ');

  return (
    <View style={{ height }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <Svg width={width} height={height}>
          <Line
            x1={0}
            x2={width}
            y1={yOf(0)}
            y2={yOf(0)}
            stroke={colors.border}
            strokeDasharray="4 4"
          />
          {values.length > 1 && (
            <Polyline points={points} fill="none" stroke={color} strokeWidth={2} />
          )}
        </Svg>
      )}
    </View>
  );
}
