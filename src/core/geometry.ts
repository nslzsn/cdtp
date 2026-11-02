// Zemin geometrisi. Homografi (DLT) Faz 2'de eklenecek.

import type { Pose } from './types';

/**
 * Paralaks katsayısı.
 * Varsayım: kamera zeminden H_cam yükseklikte, robot marker'ı zeminden h_r yukarıda.
 * Zemin homografisiyle bulunan konum, kamera nadirinden bakıldığında benzer üçgenler gereği
 * gerçekte olduğundan H_cam / (H_cam − h_r) kat uzakta görünür. Düzeltme için yer değiştirme
 * vektörü k = (H_cam − h_r) / H_cam ile çarpılır. Mesafeler göreli olduğundan nadir bilinmese de
 * yer değiştirmeyi ölçeklemek yeterlidir.
 */
export function parallaxFactor(camHeightM: number, markerHeightM: number): number {
  return (camHeightM - markerHeightM) / camHeightM;
}

export function distM(a: Pick<Pose, 'xM' | 'yM'>, b: Pick<Pose, 'xM' | 'yM'>): number {
  return Math.hypot(b.xM - a.xM, b.yM - a.yM);
}
