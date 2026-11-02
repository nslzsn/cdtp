// Kamera önizlemesi yer tutucusu: VisionCamera (Faz 6) gelene kadar zemin düzlemini
// kuşbakışı çizer. Overlay katmanları (robot kutusu, yön oku, iz) gerçek kamerada da aynı kalacak.

import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { G, Line, Polygon, Polyline, Rect, Text as SvgText } from 'react-native-svg';

import { SIM_WORLD } from '@/adapters/demo/scenario';
import type { Pose } from '@/core/types';
import { tr } from '@/i18n/tr';
import { colors, font, radius, space } from '@/theme';

const ROBOT_L_M = 0.2;
const ROBOT_W_M = 0.16;
const BOX_M = 0.07;
const MARKER_M = 0.1;
const GRID_STEP_M = 0.1;
const CALIB_IDS = [10, 11, 12, 13] as const;

export function SimCameraView({
  pose,
  trail = [],
  boxVisible = true,
  recording = false,
  showCalib = false,
  showStation = true,
  label = tr.run.cameraPlaceholder,
  aspect = 16 / 10,
}: {
  pose: Pose | null;
  trail?: readonly { xM: number; yM: number }[];
  boxVisible?: boolean;
  recording?: boolean;
  showCalib?: boolean;
  showStation?: boolean;
  label?: string;
  aspect?: number;
}) {
  const [w, setW] = useState(0);
  const h = w / aspect;
  const { x0, y0, x1, y1 } = SIM_WORLD.view;
  const k = Math.min(w / (x1 - x0), h / (y1 - y0));
  const sx = (x: number) => (x - x0) * k;
  const sy = (y: number) => (y1 - y) * k;
  const { wM, hM } = SIM_WORLD.rect;
  const corners: [number, number][] = [
    [0, 0],
    [wM, 0],
    [wM, hM],
    [0, hM],
  ];

  const gridX: number[] = [];
  for (let x = Math.ceil(x0 / GRID_STEP_M) * GRID_STEP_M; x <= x1; x += GRID_STEP_M) gridX.push(x);
  const gridY: number[] = [];
  for (let y = Math.ceil(y0 / GRID_STEP_M) * GRID_STEP_M; y <= y1; y += GRID_STEP_M) gridY.push(y);

  const markerPx = MARKER_M * k;

  return (
    <View
      style={[styles.wrap, { aspectRatio: aspect }]}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
    >
      {w > 0 && (
        <Svg width={w} height={h}>
          <Rect x={0} y={0} width={w} height={h} fill="#0E141B" />
          {gridX.map((x) => (
            <Line key={`gx${x.toFixed(2)}`} x1={sx(x)} x2={sx(x)} y1={0} y2={h} stroke="#17202A" />
          ))}
          {gridY.map((y) => (
            <Line key={`gy${y.toFixed(2)}`} y1={sy(y)} y2={sy(y)} x1={0} x2={w} stroke="#17202A" />
          ))}

          {/* Kalibrasyon dikdörtgeni */}
          <Polygon
            points={corners.map(([x, y]) => `${sx(x)},${sy(y)}`).join(' ')}
            fill="none"
            stroke={showCalib ? colors.overlayCalib : '#26313D'}
            strokeWidth={showCalib ? 2 : 1}
            strokeDasharray="6 4"
          />
          {showCalib &&
            corners.map(([x, y], i) => (
              <G key={`m${CALIB_IDS[i]}`}>
                <Rect
                  x={sx(x) - markerPx / 2}
                  y={sy(y) - markerPx / 2}
                  width={markerPx}
                  height={markerPx}
                  fill="none"
                  stroke={colors.overlayCalib}
                  strokeWidth={2}
                />
                <SvgText
                  x={sx(x)}
                  y={sy(y) - markerPx / 2 - 4}
                  fill={colors.overlayCalib}
                  fontSize={12}
                  fontWeight="bold"
                  textAnchor="middle"
                >
                  {`ID ${CALIB_IDS[i]}`}
                </SvgText>
              </G>
            ))}

          {/* Şarj istasyonu (ID 2) */}
          {showStation && (
            <G>
              <Rect
                x={sx(SIM_WORLD.station.xM) - markerPx / 2}
                y={sy(SIM_WORLD.station.yM) - markerPx / 2}
                width={markerPx}
                height={markerPx}
                fill="none"
                stroke={colors.overlayStation}
                strokeWidth={2}
              />
              <SvgText
                x={sx(SIM_WORLD.station.xM)}
                y={sy(SIM_WORLD.station.yM) - markerPx / 2 - 4}
                fill={colors.overlayStation}
                fontSize={12}
                fontWeight="bold"
                textAnchor="middle"
              >
                ID 2
              </SvgText>
            </G>
          )}

          {/* İz */}
          {trail.length > 1 && (
            <Polyline
              points={trail.map((p) => `${sx(p.xM).toFixed(1)},${sy(p.yM).toFixed(1)}`).join(' ')}
              fill="none"
              stroke={colors.overlayRobot}
              strokeOpacity={0.6}
              strokeWidth={2}
            />
          )}

          {/* Robot kutusu + yön oku + kutu marker'ı. SVG'de y aşağı olduğundan yaw işareti ters. */}
          {pose && (
            <G transform={`translate(${sx(pose.xM)}, ${sy(pose.yM)}) rotate(${-pose.yawDeg})`}>
              <Rect
                x={(-ROBOT_L_M / 2) * k}
                y={(-ROBOT_W_M / 2) * k}
                width={ROBOT_L_M * k}
                height={ROBOT_W_M * k}
                fill="rgba(79,163,255,0.15)"
                stroke={colors.overlayRobot}
                strokeWidth={2}
              />
              <Polygon
                points={`${(ROBOT_L_M / 2) * k + 14},0 ${(ROBOT_L_M / 2) * k},-8 ${(ROBOT_L_M / 2) * k},8`}
                fill={colors.overlayRobot}
              />
              <Line
                x1={0}
                y1={0}
                x2={(ROBOT_L_M / 2) * k}
                y2={0}
                stroke={colors.overlayRobot}
                strokeWidth={2}
              />
              {boxVisible && (
                <Rect
                  x={(-BOX_M / 2) * k}
                  y={(-BOX_M / 2) * k}
                  width={BOX_M * k}
                  height={BOX_M * k}
                  fill="none"
                  stroke={colors.overlayBox}
                  strokeWidth={2}
                />
              )}
            </G>
          )}
        </Svg>
      )}
      <View style={styles.labelRow} pointerEvents="none">
        <Text style={styles.label}>{label}</Text>
        {recording && (
          <View style={styles.rec}>
            <View style={styles.recDot} />
            <Text style={styles.recText}>{tr.run.recording}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#0E141B',
  },
  labelRow: {
    position: 'absolute',
    top: space.sm,
    left: space.sm,
    right: space.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    color: colors.textDim,
    fontSize: font.xs,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  rec: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  recDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.err },
  recText: { color: colors.err, fontWeight: '800', fontSize: font.xs },
});
