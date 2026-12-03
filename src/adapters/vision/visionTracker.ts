import { distM } from '@/core/geometry';
import type { Pose } from '@/core/types';
import { activeCalibration, useCalibration } from '@/stores/calibrationStore';

// GÖRÜNTÜ İŞLEME TASLAĞI (Vision Adapter)
// Henüz eğitilmiş YOLO modeli olmadığı için şimdilik sabit/varsayılan koordinat üretir.
// Model (.tflite) hazır olduğunda yalnızca "detectObjectsMock" fonksiyonunun içi doldurulacaktır.

export interface VisionDetection {
  robotVisible: boolean; // Kamerada robot görünüyor mu?
  boxVisible: boolean;   // Kamerada ilaç kutusu görünüyor mu?
  pose: Pose;            // Robotun zemin düzlemindeki konumu (xM, yM, yawDeg)
  boxOffsetM: number;    // İlaç kutusunun robot merkezinden kayma mesafesi (metre)
  boxOnRobot: boolean;   // İlaç kutusu robotun üzerinde mi (alındı/taşınıyor onayı)?
}

// Varsayılan ölçek (Henüz kalibrasyon yapılmadıysa veya DLT homografi eklenene kadar kullanılır)
const DEFAULT_METERS_PER_PIXEL = 0.0025;
const DEFAULT_FRAME_WIDTH_PX = 640;
const DEFAULT_FRAME_HEIGHT_PX = 480;

// Kutu ile robot merkezleri arasındaki kabul edilebilir maksimum kayma (metre)
const MAX_BOX_OFFSET_M = 0.15;

/**
 * Piksel koordinatını metre cinsinden zemin noktasına çevirir.
 * Aktif kalibrasyon varsa paralaks (yükseklik) düzeltmesini uygular.
 */
function pixelToFloorPose(px: number, py: number): Pose {
  const cal = activeCalibration(useCalibration.getState().versions);

  // Kalibrasyon yapılmışsa alan genişliğine göre ölçekle, yoksa varsayılanı kullan
  const scaleX = cal ? cal.rectWidthM / DEFAULT_FRAME_WIDTH_PX : DEFAULT_METERS_PER_PIXEL;
  const scaleY = cal ? cal.rectHeightM / DEFAULT_FRAME_HEIGHT_PX : DEFAULT_METERS_PER_PIXEL;
  const k = cal ? cal.parallaxFactor : 1;

  // TODO (Faz 2): geometry.ts içine DLT Homografi eklendiğinde burası matris dönüşümüyle güncellenecek.
  return {
    xM: px * scaleX * k,
    yM: py * scaleY * k,
    yawDeg: 0,
  };
}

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
 * Kamera karesini analiz ederek robotun konumunu ve ilaç kutusunun durumunu üretir.
 */
export function analyzeFrame(): VisionDetection {
  const { robot, box } = detectObjectsMock();

  const robotVisible = robot !== null && robot.conf > 0.5;
  const boxVisible = box !== null && box.conf > 0.5;

  const pose: Pose =
    robotVisible && robot ? pixelToFloorPose(robot.x, robot.y) : { xM: 0, yM: 0, yawDeg: 0 };

  let boxOffsetM = 999;
  if (robotVisible && boxVisible && robot) {
    const boxPose = pixelToFloorPose(box.x, box.y);
    boxOffsetM = distM(pose, boxPose);
  }

  const boxOnRobot = robotVisible && boxVisible && boxOffsetM <= MAX_BOX_OFFSET_M;

  return {
    robotVisible,
    boxVisible,
    pose,
    boxOffsetM,
    boxOnRobot,
  };
}
