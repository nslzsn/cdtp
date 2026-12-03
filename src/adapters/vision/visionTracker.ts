import type { Pose } from '@/core/types';

// GÖRÜNTÜ İŞLEME TASLAĞI (Vision Adapter)
// Henüz eğitilmiş YOLO modeli olmadığı için şimdilik sabit/varsayılan koordinat üretir.
// Model (.tflite) hazır olduğunda yalnızca "detectObjectsMock" fonksiyonunun içi doldurulacaktır.

export interface VisionDetection {
  robotVisible: boolean;      // Kamerada robot görünüyor mu?
  boxVisible: boolean;        // Kamerada ilaç kutusu görünüyor mu?
  pose: Pose;                 // Robotun zemin düzlemindeki konumu (xM, yM, yawDeg)
  boxOffsetM: number;         // İlaç kutusunun robot merkezinden kayma mesafesi (metre)
  boxOnRobot: boolean;        // İlaç kutusu robotun üzerinde mi (alındı/taşınıyor onayı)?
}

// 1 pikselin gerçek hayatta kaç metreye denk geldiği (test ortamı kurulunca kalibre edilecek)
const METERS_PER_PIXEL = 0.0025;

// Kutu ile robot merkezleri arasındaki kabul edilebilir maksimum kayma (metre)
const MAX_BOX_OFFSET_M = 0.15;

/**
 * Kamera karesinden nesneleri bulan fonksiyon.
 * ŞİMDİLİK TASLAK: Gerçek model gelene kadar test amaçlı sabit piksel koordinatı döner.
 */
export function detectObjectsMock(): {
  robot: { x: number; y: number; conf: number } | null;
  box: { x: number; y: number; conf: number } | null;
} {
  // TODO (3. Adım): Buraya eğitilmiş best.tflite modelinin çıktısı bağlanacak.
  return {
    robot: { x: 320, y: 240, conf: 0.95 },
    box: { x: 322, y: 238, conf: 0.90 },
  };
}

/**
 * Tespit edilen koordinatlara bakarak:
 * 1) Robot ve kutu görünüyor mu?
 * 2) Robot nerede duruyor (Pose)?
 * 3) İlaç kutusu robotun üzerinde mi?
 * sorularını cevaplar.
 */
export function analyzeFrame(): VisionDetection {
  const { robot, box } = detectObjectsMock();

  const robotVisible = robot !== null && robot.conf > 0.5;
  const boxVisible = box !== null && box.conf > 0.5;

  // Piksel koordinatını metre cinsinden Pose yapısına çevir
  const pose: Pose = {
    xM: robotVisible && robot ? robot.x * METERS_PER_PIXEL : 0,
    yM: robotVisible && robot ? robot.y * METERS_PER_PIXEL : 0,
    yawDeg: 0,
  };

  // Robot ile kutu arasındaki mesafeyi (kayma miktarını) hesapla
  let boxOffsetM = 999;
  if (robotVisible && boxVisible && robot && box) {
    const dx = (box.x - robot.x) * METERS_PER_PIXEL;
    const dy = (box.y - robot.y) * METERS_PER_PIXEL;
    boxOffsetM = Math.hypot(dx, dy);
  }

  // İkisi de görünüyorsa ve aralarındaki mesafe eşik değerin altındaysa "kutu robotun üstünde" say
  const boxOnRobot = robotVisible && boxVisible && boxOffsetM <= MAX_BOX_OFFSET_M;

  return {
    robotVisible,
    boxVisible,
    pose,
    boxOffsetM,
    boxOnRobot,
  };
}
