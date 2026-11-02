# CDTP Mobil İzleme ve Değerlendirme Uygulaması — Ana Prompt

> Bu dosya hem ilk prompt hem de proje kökündeki `CLAUDE.md` olarak kullanılabilir.
> Ajan: Bu dokümanı baştan sona oku, sonra **Bölüm 12'deki fazları sırayla, durmadan** uygula. Yalnızca gerçekten engellendiğinde (ör. derleme ortamı eksik) dur ve sor. Her faz sonunda `tsc`, `jest` ve lint'i çalıştır, kırmızıysa düzeltmeden sonraki faza geçme. Her faz sonunda anlamlı bir git commit at.

---

## 1. Bağlam

YTÜ Elektrik-Elektronik Fakültesi, 2026-2027 Güz ÇDTP projesi: **İki Tekerlekli Ev İçi Hasta Destek Robotu**. Robot iki teker üzerinde aktif dengede durur, giyilebilir eldivenden gelen 5 komutla (ileri, geri, sola, sağa, dur) ilaç kutusunu hedefe taşır, sonra IR ile şarj istasyonunu bulup kendiliğinden şarja yerleşir.

Bu repo **Modül D: Mobil İzleme ve Değerlendirme** uygulamasıdır. Uygulama:
- Robota kablosuz bağlanır, robottan **1 Hz** gelen şarj durumu ve eğim açısını canlı gösterir,
- **Telefonun kendi kamerasıyla** robotun hareketini, yönünü, mesafesini ve dönüş açısını ölçer,
- Seçilen görevin geçip geçmediğine **otomatik** karar verir,
- Sonucu video + zaman damgalı kayıtla, **sonradan elle değiştirilemeyecek** biçimde raporlar.

Bu modül final değerlendirmesinde doğrudan **20/100 puan (Ö4)** ve bütünleşik görevde (Ö5, 4 tekrar) sonuç kaydı olarak kullanılır. Her alt test "geçti = 5 / kaldı = 0", ara puan yok. Bu yüzden **güvenilirlik ve öngörülebilirlik, özellik zenginliğinden önemlidir.**

## 2. Şartnameden gelen bağlayıcı kurallar (değiştirilemez)

1. Uygulama robotla kablosuz bağlantı kurar; kullanıcı bağlantıyı arayüzden onaylar.
2. Şarj durumu ve eğim açısı robottan **1 Hz** alınır ve canlı gösterilir.
3. Uygulama çalışırken bağlantı **2 s'den uzun kopmamalıdır.** Kopmalar ölçülüp rapora yazılır.
4. Test öncesi telefon, robotun hareket alanını gören **sabit** bir konuma konur; robot dengede ve hareketsizdir.
5. Kullanıcı görevi arayüzden seçer. **"Testi Başlat"** basıldığı an testin başlangıç zaman damgasıdır ve **kamera kaydı başlar.**
6. Test boyunca: kameradan konum/hareket takibi, canlı şarj ve eğim, sayaç (geçen süre).
7. Canlı gösterilecekler: **hareket durumu** (hareket ediyor / dönüyor / statik denge / toparlanma) ve **yön** (ileri / geri / sağ / sol).
8. Test, kullanıcı **"Testi Bitir"** dediğinde veya uygulama önceden tanımlı bitiş koşulunu **otomatik algıladığında** biter.
9. Otomatik geçti/kaldı kararı şunlara dayanır: ölçülen süre (**±2 s tolerans**), kat edilen mesafe (**0,8–1,2 m**), hareket yönü, robotun son konumu ve taşınan kutunun durumu.
10. Şarj durumu **üç kaynakla** belirlenir: kameradaki konum (istasyona göre), robot eğimi (dock'a yaslanma), batarya bilgisi.
11. Sonuç; video veya zaman damgalı kayıt, ölçülen değerler ve karar ile birlikte **sonradan elle değiştirilemeyecek** biçimde saklanır. Hiçbir ekranda sonucu düzenleme imkânı olmayacak.
12. **Uygulama robota hareket komutu GÖNDERMEZ.** Komutlar yalnızca eldivenden gelir; telefondan komut şartnameye aykırıdır. Uygulama → robot yönünde yalnızca `hello` ve `ping` mesajları vardır.
13. Final değerlendirme başladıktan sonra parametre değiştirilemez. Uygulamada bunu karşılayan bir **"Final Modu" kilidi** olacak (bkz. 9.4).
14. Mesafe ölçümü için hassas fiziksel işaret zorunlu değil, ölçümü uygulama yapar. Süre referansı jüri kronometresidir; uygulamanın süresi ±2 s içinde tutarlı olmalı.

### Test edilecek görevler

| Görev | Modül | Başarı ölçütü |
|---|---|---|
| Statik Denge | A | 30 s dengede kalma (±2 s) |
| Robot Yönlendirme | B | Doğru yön + 0,8–1,2 m mesafe |
| Şarj Etme | C | Şarj başlangıcının 5 s içinde tespiti |
| Bütünleşik Görev | E | 5 s dengede bekle → ~1 m git/dön → hedefte kutu düşmeden 5 s bekle → istasyona otonom yerleş → şarj başlar |

## 3. Teknoloji yığını (kesin)

- **Expo (güncel kararlı SDK) + React Native + TypeScript (strict)**
- **Expo Go KULLANILMAYACAK.** Native modül gerektiği için **development build**: `expo-dev-client`, `npx expo prebuild` ve `npx expo run:android`. EAS zorunlu değil, yerel derleme yeterli.
- **Hedef platform: yalnız Android** (minSdk 26). iOS kapsam dışı ama kod iOS'u imkânsız kılacak şekilde yazılmasın.
- Navigasyon: **expo-router**
- Durum yönetimi: **zustand**
- Kamera ve kayıt: **react-native-vision-camera (v4)** + **react-native-worklets-core** (frame processor)
- Görüntü işleme: **OpenCV Android SDK** (Maven Central, `org.opencv:opencv:4.10.0` veya güncel 4.x), **ArUco** (`org.opencv.objdetect.ArucoDetector`). Kotlin ile yazılmış bir **VisionCamera Frame Processor Plugin** olarak çalışır.
- Yerel native modül: `modules/cdtp-native` (**Expo Modules API**, Kotlin). Görevleri:
  1. `detectAruco` frame processor plugin
  2. `bindProcessToWifi()` / `unbindProcess()`: `ConnectivityManager.bindProcessToNetwork` ile uygulamayı robotun internetsiz Wi-Fi ağına bağlar (Android'in mobil veriye kaçmasını engeller, 2 s kuralı için kritik)
  3. `sha256File(uri)`: büyük video dosyasını akışla hash'ler
- Haberleşme: yerleşik **WebSocket** (ek kütüphane yok)
- Kalıcılık: **expo-sqlite** (append-only olay günlüğü), **expo-file-system** (video, rapor)
- Hash: **expo-crypto** (SHA-256, string), native `sha256File` (dosya)
- Rapor: **expo-print** (PDF), **expo-sharing**; QR için `react-native-qrcode-svg`
- Grafik: `react-native-svg` ile hafif, elle yazılmış sparkline (ağır grafik kütüphanesi yok)
- Test: **jest** (+ `jest-expo`), çekirdek mantık saf TS fonksiyonları olarak test edilir
- Araçlar: `tools/mock-robot` (Node + `ws`), `tools/markers` (Python + OpenCV, basılabilir ArUco PDF)
- Kod kalitesi: ESLint + Prettier, `tsc --noEmit` temiz

Kütüphane sürümlerini kurmadan önce seçilen Expo SDK ile uyumluluğunu kontrol et (`npx expo install` kullan). Bir paket uyumsuzsa en yakın uyumlu çözümü seç ve README'ye not düş.

## 4. Sistem mimarisi

```
┌───────────────┐  ESP-NOW (kanal sabit)  ┌──────────────────────┐   IR 38 kHz   ┌────────────────┐
│ Eldiven       │ ──────────────────────► │ Robot (ESP32-WROOM)  │ ◄──────────── │ Şarj istasyonu │
│ ESP32-C3+IMU  │   5 komut               │ Wi-Fi SoftAP         │   pogo/bakır  │ CHG LED (donan.)│
└───────────────┘                         │ ws://192.168.4.1:81  │ ────────────► └────────────────┘
                                          └──────────┬───────────┘
                                                     │ WebSocket, JSON, telemetri 1 Hz (+ping/pong)
                                                     ▼
┌───────────────────────────────────────────────────────────────────────────────────────────────┐
│ Telefon (bu uygulama)                                                                         │
│  ConnectionManager ─► TelemetryStore ─┐                                                       │
│  CameraX/VisionCamera ─► detectAruco(native) ─► VisionTracker ─► MotionClassifier ─┐          │
│                                                                  ▼                 ▼          │
│                                              TaskEvaluator (görev durum makinesi, saf TS)     │
│                                                                  ▼                            │
│                                  EventLog (SQLite, hash zinciri, append-only) ─► ReportBuilder│
└───────────────────────────────────────────────────────────────────────────────────────────────┘
```

- Robot **SoftAP** açar (varsayılan SSID `CDTP-ROBOT`, IP `192.168.4.1`, WebSocket port `81`, yol `/ws`). Bunların hepsi Ayarlar'dan değiştirilebilir. Eldiven ESP-NOW kullandığı için robot Wi-Fi kanalı sabit tutulur. Bu robot tarafının işi, ama README'de not olarak yer alsın.
- Geliştirme sırasında telefon, bilgisayarda çalışan `mock-robot`'a bağlanır (aynı ağ, bilgisayarın IP'si).
- **Katman kuralı:** `src/core/**` saf TypeScript'tir. React, Expo veya native import'u yoktur, %100 birim test edilebilir. UI ve native sadece adaptördür.

## 5. Haberleşme protokolü v1

Taşıma: WebSocket text frame, UTF-8 JSON, her mesajda `type` ve `v:1`.

### Robot → Uygulama

```ts
// 1 Hz (robot isterse 2–5 Hz gönderebilir; uygulama ≥1 Hz bekler)
type Telemetry = {
  type: "tel"; v: 1;
  seq: number;        // artan sayaç, robot açılışında 0
  t_ms: number;       // robot millis()
  tilt_deg: number;   // gövde eğim açısı (+ ileri)
  vbat: number;       // 3S paket gerilimi (V), 9.0–12.6
  soc?: number;       // 0–100, yoksa uygulama vbat'tan tahmin eder
  chg: 0 | 1;         // şarj plakasında gerilim / şarj devresi aktif
  dock?: 0 | 1;       // robot yerleştiğine inanıyor (IR hizalandı + motorlar durdu)
  mode?: "IDLE"|"BAL"|"MOVE"|"TURN"|"RECOVER"|"DOCKING"|"DOCKED"|"ESTOP";
  cmd?: "F"|"B"|"L"|"R"|"S"|null;   // eldivenden son alınan komut
};
type Info = { type: "info"; v: 1; fw: string; robot_id: string };
type Pong = { type: "pong"; v: 1; seq: number; t_ms: number };
```

### Uygulama → Robot (yalnızca bunlar, hareket komutu YOK)

```ts
type Hello = { type: "hello"; v: 1; app: "cdtp-mobile"; app_ver: string };
type Ping  = { type: "ping";  v: 1; seq: number };   // 500 ms'de bir
```

- Bilinmeyen alanlar yok sayılır. Eksik zorunlu alan olursa paket reddedilir ve `protocol_error` olarak loglanır.
- Doğrulama **zod** ile `src/core/protocol.ts` içinde yapılır.
- `docs/PROTOCOL.md` dosyası bu bölümün aynısı olsun; Elektronik ekibine verilecek.

## 6. Bağlantı yönetimi (D3)

- Durumlar: `DISCONNECTED → CONNECTING → CONNECTED ⇄ DEGRADED → LOST`
- Son paketten bu yana geçen süre (`age`):
  - `age > 1200 ms` → **DEGRADED** (sarı)
  - `age > 2000 ms` → **LOST** (kırmızı). Rapora "2 s kuralı ihlali" olarak işlenir.
- Kopunca hemen otomatik yeniden bağlan: 250 ms başlangıç, en fazla 1 s backoff, sonsuz deneme.
- Bağlanırken önce `bindProcessToWifi()` çağrılır.
- Ölçülecek metrikler: anlık telemetri frekansı (Hz, 5 s kayan pencere), `seq` boşlukları (kayıp paket), **maksimum boşluk (ms)**, RTT (ping/pong), toplam kopma sayısı. Bunların hepsi rapora girer.
- Bağlantı ekranında büyük bir durum rozeti olacak: `● Bağlı · 1,0 Hz`.

## 7. Görüntü işleme (D6–D11)

### 7.1 İşaretleyiciler (ArUco `DICT_4X4_50`)

| ID | Nerede | Boyut (varsayılan) |
|---|---|---|
| 0 | Robotun üstü, **yatay**, ok işareti robotun ileri yönünü gösterir | 10 cm |
| 1 | İlaç kutusunun üstü | 6 cm |
| 2 | Şarj istasyonu (zemine yakın, yatay ya da istasyon önünde) | 10 cm |
| 10–13 | Zemin kalibrasyonu: bilinen dikdörtgenin 4 köşesi | 10 cm |

`tools/markers/generate.py` bu işaretleyicileri **gerçek boyutta** (A4 PDF, kenarında ölçek çizgisi ile) üretmeli.

### 7.2 Native dedektör

- `detectAruco(frame)` frame processor plugin (Kotlin). Yalnız **Y (luminance) düzlemi** `Mat(CV_8UC1)` olarak sarılır, kopyalama en aza indirilir. Gerekirse uzun kenar 960 px'e küçültülür.
- Dönüş: `{ w, h, rotation, ts, markers: [{ id, corners: [[x,y]×4] }] }`
- Hedef: orta segment bir telefonda **≥15 FPS işleme.** Kayıt ve frame processor aynı anda çalışır. Frame processor `runAtTargetFps(15)` ile sınırlanır.

### 7.3 Kalibrasyon (D6) – piksel → metre

1. Kullanıcı telefonu sabitler, zemine ID 10–13'ü bilinen dikdörtgen köşelerine koyar (varsayılan 1,00 m × 0,60 m, düzenlenebilir).
2. Uygulama 4 marker merkezinden **zemin homografisini** `H` hesaplar (DLT, `src/core/geometry.ts`, saf TS, OpenCV'siz). Yeniden izdüşüm hatasını cm olarak gösterir. Hata > 2 cm ise uyarı verir.
3. **Paralaks düzeltmesi:** Robot marker'ı zemin değil, h_r yüksekliğindedir. Kullanıcı kamera yüksekliği `H_cam` ve robot marker yüksekliği `h_r` girer. Zemin homografisiyle bulunan konum, kamera nadirine göre `(H_cam − h_r)/H_cam` katsayısıyla ölçeklenir. Kamera nadiri kalibrasyonda kullanıcıdan alınır, alınamazsa yalnızca **yer değiştirme vektörü** bu katsayıyla düzeltilir. Bu yeterlidir, çünkü ölçülen mesafeler göreli. Formül ve varsayım koda yorum olarak yazılsın.
4. Kalibrasyon JSON olarak saklanır. Hash'i her rapora girer. Kalibrasyon ekranı bunu kaydeder; kalibrasyon kayıtları sonradan değiştirilmez, yeni bir sürüm olarak eklenir.

### 7.4 Takip ve durum kestirimi (D7–D9)

- Robot pozu (zemin düzleminde, metre): `x, y` ve `yaw` (marker köşe sırasından).
- Pozlar, sabit hızlı bir **Kalman** ya da **α-β filtresi** ile yumuşatılır. 500 ms'ye kadar görülmeyen kareler tahminle doldurulur. Daha uzun kayıplarda `visibility` metriği düşer.
- **Hareket durumu (D8),** 0,5 s kayan pencereyle:
  - `|v| > 5 cm/s` → **Hareket**
  - `|yaw_rate| > 20°/s` ve `|v| < 8 cm/s` → **Dönüş**
  - ikisi de değil → **Statik denge**
  - Telemetride `|tilt| > 6°` ve ardından 10 s içinde `< 3°` → **Toparlanma**
  - Eşikler `src/core/config.ts` içinde merkezi olarak tutulur.
- **Yön:** Hız vektörünün robot ileri vektörüne izdüşümü pozitifse **ileri**, negatifse **geri**. Yaw artıyorsa **sol**, azalıyorsa **sağ** (işaret konvansiyonunu sabitle ve test et).
- **Ölçümler (D9):** Net yer değiştirme (başlangıç → son, m), toplam yol (m), net dönüş (°).

### 7.5 Kutu (D11) ve şarj (D10)

- **Kutu düştü:** Robot görünürken kutu marker'ı (ID 1) **≥1,0 s** görünmez olursa ya da robot merkezine yatay uzaklığı **>15 cm** olursa. Tek karelik kayıplar yok sayılır.
- **Şarj doğrulaması (üç kaynak):**
  - (a) **Kamera:** Robot, istasyon marker'ına ≤ `dockRadius` (varsayılan 20 cm) uzaklıkta ve hareketsiz.
  - (b) **Eğim:** Tilt son 2 s'de stabil (|Δθ| < 1°), istenirse dock eğim aralığında.
  - (c) **Batarya:** `chg == 1`, ek olarak `vbat` düşmüyor.
  - **"Şarj başladı" zamanı:** üçünün birlikte sağlandığı ilk an.
  - **"Yerleşme" zamanı:** (a) ilk sağlandığında.
  - Ölçüt: `şarj_başladı − yerleşme ≤ 5 s`.

## 8. Görev değerlendirme (D12)

Her görev `src/core/tasks/` altında saf bir **durum makinesi**dir: `(state, sample) → state`. `sample`, birleştirilmiş zaman serisidir (telemetri + vizyon + bağlantı olayları). Aynı kayıt tekrar oynatıldığında **deterministik** olarak aynı sonucu vermelidir. Bu, raporun doğrulanabilirliğinin temelidir.

| Görev | Otomatik bitiş | GEÇTİ koşulu |
|---|---|---|
| **Statik Denge** | Başlangıçtan 32 s sonra ya da erken başarısızlık | `30 ± 2 s` boyunca: yer değiştirme < 10 cm, \|tilt\| < 15°, kutu yerinde, LOST yok, robot görünürlüğü ≥ %90 |
| **Robot Yönlendirme** | Robot ≥0,3 m hareket ettikten sonra 3 s hareketsiz kalınca ya da 60 s | Başlatmadan önce kullanıcı beklenen yönü seçer (İleri/Geri). Net yer değiştirme o yönde **0,8–1,2 m**, yanlış yönde hareket yok, kutu yerinde |
| **Şarj Etme** | Şarj doğrulanınca ya da 60 s | 7.5'teki üç kaynak sağlanır ve **≤5 s** |
| **Bütünleşik Görev** | Şarj doğrulanınca ya da 300 s | Fazlar sırayla: `BEKLE_5s` (statik, ±2 s) → `TAŞIMA` (≥0,8 m yer değiştirme, dönüş içerebilir) → `HEDEFTE_5s` (statik, kutu yerinde, ±2 s) → `İSTASYONA_YAKLAŞMA` → `ŞARJ` (≤5 s). Hiçbir fazda kutu düşmez, LOST yok |

- Ek olarak **"Eldiven Komut Testi"** modu (Ö2 için yardımcı, puanlamaya girmez): her komut sonrası ~0,5 m ya da ~90° ölçümü yapılır, tepki gecikmesi telemetrideki `cmd` değişimiyle ilk hareket arasındaki süre olarak ölçülür.
- Karar nesnesi: `{ result: "PASS"|"FAIL", reasons: string[], metrics: {...}, criteria: {...} }`. **Her FAIL'in insan okunur bir sebebi olmalı** (örn. "Mesafe 1,34 m > 1,20 m").
- Kullanıcı "Testi Bitir"e basarsa değerlendirme o anki veriyle yapılır. Erken bitirme de loga yazılır.

## 9. Değiştirilemez kayıt ve rapor (D13)

### 9.1 Olay günlüğü

- SQLite tablosu: `events(id INTEGER PK, test_id, ts_ms, kind, payload_json, prev_hash, hash)`
- `hash = SHA256(prev_hash + "|" + canonicalJSON({test_id, ts_ms, kind, payload}))`. Canonical JSON'da anahtarlar sıralıdır ve sayılar sabit hassasiyettedir.
- **Genesis olayı:** `app_ver`, cihaz modeli, görev tipi, kalibrasyon hash'i, config (eşikler) hash'i, final modu durumu.
- SQLite **trigger**'ları ile `UPDATE` ve `DELETE` `events` üzerinde `RAISE(ABORT)` yapar. Kodda bu tabloya güncelleme fonksiyonu **yazılmaz.**
- Loglanacaklar:
  - Her telemetri paketi
  - Vizyon örnekleri, 5 Hz'e seyreltilmiş
  - Faz geçişleri
  - Bağlantı olayları
  - Başlat ve bitir anları
  - Video dosya yolu ve hash'i
  - Karar

### 9.2 Bitirme

1. Kayıt durdurulur, video `documents/tests/<test_id>/video.mp4`'e taşınır, `sha256File` alınır.
2. `result` olayı yazılır (karar + metrikler + video hash). Bu olayın hash'i **son hash**tir.
3. Rapor üretilir:
   - `report.json`: tüm olaylar + doğrulama bilgisi
   - `report.pdf`: özet tablo, ölçüt–ölçülen karşılaştırması, yol çizimi (SVG), tilt grafiği, bağlantı metrikleri, video hash, son hash ve son hash'in QR'ı

### 9.3 Doğrulama ekranı

Geçmişteki bir testin zincirini baştan hesaplar, video hash'ini yeniden alır ve ✅ **Doğrulandı** ya da ❌ **Bozulmuş** gösterir. Kayıtlı olaylar tekrar oynatılınca kararın aynı çıktığını da kontrol eder.

### 9.4 Final Modu

Ayarlar'da PIN ile açılır. Açıkken tüm eşikler ve kalibrasyon **salt okunur** olur ve her rapora `final_mode: true` ile config hash'i yazılır. Kapatmak da loglanır.

**UI kuralı:** Hiçbir ekranda sonucu, süreyi ya da metrikleri düzenleme imkânı olmayacak. Rapor yalnızca paylaşılabilir.

## 10. Ekranlar (expo-router)

1. **Bağlan** `/`
   - SSID ve IP bilgisi, "Bağlan" butonu, büyük durum rozeti, Hz, son paket yaşı, maksimum boşluk.
   - "Bağlantıyı onayla" adımı (şartname: kullanıcı onaylar).
   - Mock bağlantı için kısayol.
2. **Kalibrasyon** `/calibrate`
   - Canlı kamera, algılanan marker'ların overlay'i.
   - Dikdörtgen ölçüleri, `H_cam`, `h_r`.
   - Yeniden izdüşüm hatası, kaydet.
3. **Görev Seç** `/tasks`
   - 4 resmi görev ve yardımcı mod.
   - Ön koşul kontrolü: bağlantı var, kalibrasyon var, robot ve kutu marker'ı görünüyor.
4. **Canlı Test** `/run`
   - Tam ekran kamera önizlemesi, robot kutusu, yön oku ve iz (trail) overlay'i.
   - Kutucuklar: **Şarj**, **Eğim** (sparkline), **Batarya**, **Süre** (büyük sayaç), **Hareket durumu**, **Yön**, **Mesafe**, **Açı**, **Kutu**, **Bağlantı rozeti**.
   - Bütünleşik görevde aktif faz göstergesi.
   - Büyük **Testi Başlat** / **Testi Bitir** butonları. Yanlışlıkla bitirmeyi önlemek için uzun basma.
   - Test sırasında ekran kapanmaz (`expo-keep-awake`), yatay yön desteklenir.
5. **Sonuç** `/result/[id]`
   - Dev **GEÇTİ / KALDI**, sebepler, ölçüt tablosu.
   - Son hash ve QR.
   - PDF, JSON ve video paylaş.
6. **Geçmiş** `/history`
   - Liste, filtre, doğrulama butonu.
7. **Ayarlar** `/settings`
   - Robot adresi, eşikler (yalnızca Final Modu kapalıyken), Final Modu, mock modu, tanılama (FPS, işleme süresi).

**Tasarım:** Koyu tema varsayılan. Laboratuvar ortamında uzaktan okunabilen büyük tipografi. Arayüz dili **Türkçe**. Metinler `src/i18n/tr.ts` içinde tutulur, kodda gömülü string olmaz. Durum renkleri: yeşil = iyi, sarı = uyarı, kırmızı = hata, ve yalnızca renge bağlı kalmaz (ikon + metin de olur).

## 11. Klasör yapısı

```
app/                     # expo-router ekranları
src/
  core/                  # SAF TS — React/Expo/native import YASAK
    protocol.ts          # zod şemaları
    connection/          # durum makinesi, metrikler (zamanlayıcı enjekte edilir)
    geometry.ts          # homografi, paralaks, açı
    tracking/            # filtre, hareket sınıflandırıcı
    tasks/               # staticBalance.ts, guidance.ts, charging.ts, integrated.ts, gloveTest.ts
    log/                 # canonicalJson.ts, hashChain.ts (hash fonksiyonu enjekte)
    config.ts            # tüm eşikler tek yerde
  adapters/              # websocket, sqlite, camera, native modül sarmalayıcıları
  stores/                # zustand
  components/
  i18n/tr.ts
modules/cdtp-native/     # Expo module (Kotlin): detectAruco, bindProcessToWifi, sha256File
tools/
  mock-robot/            # Node ws sunucusu, senaryolar
  markers/               # generate.py → markers.pdf
  replay/                # kayıtlı test JSON'unu core üzerinden tekrar oynatan CLI
firmware-reference/      # ESP32 Arduino örneği: SoftAP + WebSocket telemetri (Elektronik ekibine)
docs/
  PROTOCOL.md  ARCHITECTURE.md  TEST_PROTOCOL.md
__tests__/ (veya modül yanında *.test.ts)
```

## 12. Uygulama fazları (sırayla, durmadan)

1. **İskelet:** Expo TS projesi, expo-router, ESLint/Prettier, jest, zustand, i18n, tema, boş ekranlar. `tsc`, `jest` ve lint yeşil olmalı. Git init ve ilk commit.
2. **Çekirdek mantık + testler:**
   - `protocol`, `canonicalJson`, `hashChain`, `geometry` (homografi ve paralaks testleri bilinen noktalarla), `tracking`, `connection` metrikleri, dört görev değerlendiricisi.
   - Testler sentetik zaman serileriyle yazılır (`__fixtures__`): her görev için en az bir GEÇTİ, birden fazla KALDI senaryosu (mesafe az/fazla, yanlış yön, kutu düştü, 2 s kopma, süre toleransı dışı, şarj 5 s'yi aştı).
   - Çekirdek kapsamı ≥%85.
3. **Mock robot:** `tools/mock-robot`, senaryolu (`--scenario static|guidance|charging|integrated|flaky`). `flaky` rastgele 1,5–3 s kopmalar üretir. `npm run mock-robot`.
4. **Bağlantı + canlı telemetri UI:** WebSocket adaptörü, ConnectionManager, Bağlan ekranı, telemetri kutucukları, sparkline. Mock robotla uçtan uca çalışmalı.
5. **Native modül:** `modules/cdtp-native`: Expo module + config plugin, OpenCV bağımlılığı, `detectAruco` frame processor plugin, `bindProcessToWifi`, `sha256File`. `npx expo prebuild` ve `npx expo run:android` derlenmeli.
6. **Kamera + kalibrasyon + takip:** VisionCamera önizleme ve overlay, kalibrasyon ekranı, takip, hareket ve yön gösterimi. Kayıt + frame processor aynı anda çalışmalı.
7. **Test akışı:** Görev seç → Başlat (zaman damgası + kayıt) → canlı değerlendirme → otomatik ya da manuel bitiş → karar.
8. **Kayıt ve rapor:** SQLite + trigger'lar, hash zinciri, video hash, PDF/JSON, Sonuç ekranı, Geçmiş, Doğrulama, Final Modu.
9. **Araçlar ve dokümantasyon:**
   - `tools/markers`, `tools/replay`, `firmware-reference` (ESP32 Arduino, `WebSocketsServer` ile protokol v1, gerçek sensör okumaları için TODO'lu).
   - `docs/*`.
   - README: kurulum, Android cihazda dev build, mock ile çalıştırma, sahada kurulum kontrol listesi (telefon sabitleme, ışık, marker yerleşimi, kalibrasyon).
10. **Son kontrol:**
    - Tüm testler, `tsc` ve lint temiz.
    - `tools/replay` her fixture'da beklenen kararı veriyor.
    - Bilinen sınırlamalar ve sahada doğrulanması gerekenler README'de listeleniyor (gerçek cihaz FPS'i, paralaks doğruluğu, ışık).

## 13. Kodlama kuralları

- TypeScript `strict`. `any` yasak, gerekiyorsa `unknown` + daraltma.
- Birimler değişken adında: `distM`, `yawDeg`, `tMs`. Tüm zamanlar ms, monotonik saat (`performance.now()` bazlı) + duvar saati ayrı tutulur.
- Eşikler sadece `config.ts`'te. Sihirli sayı yasak.
- Çekirdek fonksiyonlar saf ve deterministik. Zaman ve hash enjekte edilir.
- Hata durumları kullanıcıya Türkçe ve eylem önerisiyle gösterilir ("Robot ağına bağlı değilsiniz → Wi-Fi ayarlarından CDTP-ROBOT'a bağlanın").
- Kamera ve frame processor için performans bütçesi: işleme < 40 ms/kare. Tanılama ekranında gösterilir.
- Telefondan robota hareket komutu gönderen hiçbir kod yazılmaz (Kural 12).

## 14. Kabul ölçütleri (bitti sayılması için)

- [ ] `npx tsc --noEmit`, `npm test`, `npm run lint` hatasız
- [ ] `npx expo run:android` gerçek cihazda derleniyor ve açılıyor
- [ ] Mock robotla: 1 Hz telemetri canlı görünüyor, `flaky` senaryoda kopmalar ölçülüp rapora giriyor, otomatik yeniden bağlanma ≤1 s
- [ ] Basılı marker'larla: kalibrasyon hatası gösteriliyor, robot (elle taşınan marker ile) takip ediliyor, hareket durumu ve yön canlı
- [ ] Dört görev de baştan sona çalışıyor, otomatik ve manuel bitiş var, GEÇTİ/KALDI sebepleriyle üretiliyor
- [ ] Rapor PDF + JSON + video hash + son hash/QR. Doğrulama ekranı sağlam kaydı onaylıyor, elle bozulmuş kaydı (test fixture'ı) reddediyor
- [ ] Uygulamada sonucu düzenleme yolu yok. `events` tablosunda UPDATE/DELETE başarısız
- [ ] `docs/PROTOCOL.md` ve `firmware-reference` Elektronik ekibine verilebilir durumda

## 15. Ekip bağlamı (gerektiğinde referans)

- **Bilgisayar 1 (bu repo sahibi):** uygulama mimarisi, telemetri protokolü, bağlantı, canlı gösterim, görev akışı, değiştirilemez rapor, sistem mimarisi dokümanı, Git.
- **Bilgisayar 2:** kamera kalibrasyonu, takip, hareket sınıflandırma, mesafe/açı, şarj doğrulama, kutu tespiti, otomatik karar. Kod `src/core/tracking`, `src/core/tasks`, `modules/cdtp-native` altında aynı repoda geliştirilir. Arayüzleri net tut ki iki kişi paralel çalışabilsin.
- **Robot donanımı (bilgi için):** ESP32-WROOM-32D, MPU6050 (eğim), 3S 18650 Li-ion (dolu 12,6 V) + 3S BMS, JGB37-520 enkoderli motorlar, BTS7960 sürücüler, acil stop, sigorta. Şarj: istasyonda 3S şarj modülü (CHG LED donanımsal), pogo pin + bakır bant, robotta Schottky diyot. IR: istasyonda NE555 ile 38 kHz modüleli 2 IR LED, robotta 2 IR alıcı. Eldiven: ESP32-C3 Super Mini + MPU6050, ESP-NOW ile robota bağlanır.
