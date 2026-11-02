// Tüm eşikler tek yerde. Başka dosyada sihirli sayı yazılmaz.

export const CONFIG = {
  connection: {
    degradedAfterMs: 1200,
    lostAfterMs: 2000,
    reconnectInitialMs: 250,
    reconnectMaxMs: 1000,
    pingIntervalMs: 500,
    hzWindowMs: 5000,
    expectedHz: 1,
  },
  motion: {
    windowMs: 500,
    moveSpeedCmS: 5,
    turnRateDegS: 20,
    turnMaxSpeedCmS: 8,
    recoverTiltDeg: 6,
    recoverSettleDeg: 3,
    recoverWindowMs: 10000,
  },
  tracking: {
    predictMaxMs: 500,
  },
  box: {
    lostMs: 1000,
    maxOffsetCm: 15,
  },
  charging: {
    dockRadiusCm: 20,
    tiltStableDeg: 1,
    tiltStableMs: 2000,
    maxDelayMs: 5000,
  },
  tasks: {
    durationToleranceMs: 2000,
    static: {
      durationMs: 30000,
      autoEndMs: 32000,
      maxDisplacementCm: 10,
      maxTiltDeg: 15,
      minVisibilityPct: 90,
    },
    guidance: {
      minDistM: 0.8,
      maxDistM: 1.2,
      startMoveM: 0.3,
      stillEndMs: 3000,
      timeoutMs: 60000,
    },
    charging: {
      timeoutMs: 60000,
    },
    integrated: {
      waitMs: 5000,
      minCarryM: 0.8,
      atTargetMs: 5000,
      timeoutMs: 300000,
    },
  },
  calibration: {
    defaultRectWidthM: 1.0,
    defaultRectHeightM: 0.6,
    maxReprojErrorCm: 2,
  },
  battery: {
    vbatMin: 9.0,
    vbatMax: 12.6,
    lowSocPct: 20,
  },
  vision: {
    targetFps: 15,
    maxProcessMs: 40,
  },
  ui: {
    tiltHistoryLen: 60,
    trailMaxPoints: 400,
    longPressMs: 1500,
    tickMs: 100,
  },
} as const;

export type Config = typeof CONFIG;

/** Ayarlar ekranında düzenlenebilen eşikler (Final Modu kapalıyken). */
export interface EditableThresholds {
  durationToleranceS: number;
  guidanceMinDistM: number;
  guidanceMaxDistM: number;
  staticMaxDisplacementCm: number;
  staticMaxTiltDeg: number;
  dockRadiusCm: number;
  chargeMaxDelayS: number;
  boxMaxOffsetCm: number;
}

export const DEFAULT_THRESHOLDS: EditableThresholds = {
  durationToleranceS: CONFIG.tasks.durationToleranceMs / 1000,
  guidanceMinDistM: CONFIG.tasks.guidance.minDistM,
  guidanceMaxDistM: CONFIG.tasks.guidance.maxDistM,
  staticMaxDisplacementCm: CONFIG.tasks.static.maxDisplacementCm,
  staticMaxTiltDeg: CONFIG.tasks.static.maxTiltDeg,
  dockRadiusCm: CONFIG.charging.dockRadiusCm,
  chargeMaxDelayS: CONFIG.charging.maxDelayMs / 1000,
  boxMaxOffsetCm: CONFIG.box.maxOffsetCm,
};
