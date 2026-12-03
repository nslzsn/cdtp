# Sunum Rehberi — CDTP Mobil İzleme (Modül D)

## Nerede çalıştırmalı?

**Laptopta, tarayıcıda.** İnternet, Wi-Fi, hotspot ya da telefon gerekmez; projeksiyona da doğrudan yansıtılır.

### Sunumdan bir gün önce (bir kez)

Proje klasöründe terminal açıp:

```
npm run sunum
```

Uygulamayı derler (1–2 dk) ve tarayıcıda `http://localhost:8080` adresini açar. Açıldığını gör, terminalde `Ctrl+C` ile kapat.

### Sunum günü

```
npm run sunum:ac
```

Derleme yapmadan anında açar. Ardından:

- **F11** ile tam ekrana geç.
- Projeksiyonda yazılar küçük kalırsa **Ctrl +** ile büyüt.
- Telefon görünümü istersen: **F12** → sol üstteki telefon simgesi → cihaz olarak "Pixel 7" seç → F12 panelini kapatmadan göster.

> **Dikkat:** Sayfayı yenilemek (F5) tüm testleri ve kalibrasyonu siler. Sunumdan hemen önce bir kez F5'e basarak temiz başla, sunum sırasında basma.

### Yedek: gerçek telefonda (internet gerekir)

Laptop ve telefon internete bağlıyken:

```
npx expo start --go --tunnel ngrok
```

Terminalde ngrok kurulumu sorulursa önce `npm i --no-save @expo/ngrok@^4.1.0` çalıştır. Expo Go'da "Enter URL manually" kısmına terminalde çıkan `exp://…exp.direct` adresini yaz. İlk açılış 2–3 MB mobil veri harcar.

---

## Gösterim sırası (~6–8 dk)

Başlamadan önce: **Ayarlar → Demo senaryosu → "Başarılı"** seçili olsun.

| # | Ekran | Ne yapılır | Ne anlatılır |
|---|---|---|---|
| 1 | **Bağlan** | "Mock robota bağlan" → bekle → "Bağlantıyı onayla" | Robot SoftAP + WebSocket ile bağlanır, şartname gereği kullanıcı onaylar. Rozet `Bağlı · 1,0 Hz`: telemetri 1 Hz. Eğim, batarya, şarj canlı. Metrikler: frekans, son paket yaşı, maks. boşluk, kopma sayısı, **2 s kuralı ihlali**. Uygulama robota **hareket komutu göndermez**. |
| 2 | **Kalibrasyon** | "Kalibrasyonu kaydet" | Zemine 4 ArUco marker (ID 10–13) konur, piksel→metre dönüşümü hesaplanır. Kamera yüksekliği ve robot marker yüksekliğinden **paralaks düzeltmesi**. Kayıtlar değiştirilemez, her kayıt yeni sürüm + hash. |
| 3 | **Görevler** | "Robot Yönlendirme" → yön "İleri" → "Teste geç" | 4 resmi görev + eldiven testi. Ön koşullar otomatik kontrol edilir (bağlantı, kalibrasyon, marker'lar görünüyor mu). |
| 4 | **Canlı Test** | "Testi Başlat" → izle | Başlat anı = başlangıç zaman damgası, kamera kaydı başlar (KAYIT). Canlı: hareket durumu, yön, mesafe, açı, kutu, şarj, eğim grafiği. Robot ~1 m gidip durunca **test kendiliğinden biter**. "Testi Bitir" yanlışlıkla basılmasın diye **basılı tutma** ister. |
| 5 | **Sonuç** | Aşağı kaydır | **GEÇTİ**, ölçüt–ölçülen tablosu, yol çizimi, eğim grafiği, **son hash ve QR**. Hiçbir ekranda sonuç düzenlenemez. |
| 6 | **KALDI örneği** | Ayarlar → "Mesafe fazla" → Görevler → Teste geç → Başlat | **KALDI**, sebep insan okunur: "Mesafe 1,35 m > 1,20 m". Her KALDI'nın sebebi yazılır. |
| 7 | **Bütünleşik Görev** | Ayarlar → "Başarılı" → Görevler → "Bütünleşik Görev" → Başlat | Faz göstergesi: Bekle 5 s → Taşıma → Hedefte 5 s → İstasyona yaklaşma → Şarj. Şarj **üç kaynakla** doğrulanır (kamera konumu, eğim, batarya). ~27 s sürer. |
| 8 | **Geçmiş** | "Doğrula" | Kaydın hash'i yeniden hesaplanır → **Doğrulandı**. Kayıt sonradan değiştirilirse "Bozulmuş" çıkar. |
| 9 | **Ayarlar** | PIN `1234` → "Final Modunu aç" | Final değerlendirmede parametreler kilitlenir: eşikler ve kalibrasyon salt okunur olur. Açma/kapama günlüğe yazılır. |

İsteğe bağlı (32 s sürer): Ayarlar → "Bağlantı kopar" → **Statik Denge**. 12. saniye civarında rozet kırmızı **Koptu** olur, sonuç **KALDI: "Bağlantı 1 kez 2 s'den uzun koptu"**.

---

## Hocaya durum özeti (dürüst çerçeve)

**Hazır olan**
- Tüm arayüz ve test akışı: bağlan → onayla → kalibrasyon → görev → canlı izleme → otomatik/manuel bitiş → GEÇTİ/KALDI → geçmiş → doğrulama → Final Modu.
- Bağlantı kalitesi ölçümü ve 2 s kuralı takibi, test başına raporlama.
- Hareket durumu / yön sınıflandırıcı, paralaks hesabı, değiştirilemez kayıt için canonical JSON + SHA-256 (birim testli, 36 test).
- Türkçe, koyu tema, uzaktan okunabilir büyük yazılar, yatay ekran desteği.

**Şu an simüle edilen** (ekrandaki sarı DEMO şeridi bunu belirtir)
- Robot telemetrisi ve robotun hareketi uygulama içinden üretiliyor.
- Kamera görüntüsü yerine kuşbakışı zemin çizimi var; üzerindeki katmanlar (robot kutusu, yön oku, iz) gerçek kamerada da aynı kalacak.
- GEÇTİ/KALDI kararı basitleştirilmiş bir değerlendiriciden geliyor.

**Sıradaki adımlar**
1. Gerçek WebSocket bağlantısı + bilgisayarda çalışan mock robot (`tools/mock-robot`).
2. Görev değerlendiricilerinin şartnamedeki durum makineleri olarak yazılması (deterministik, tekrar oynatılabilir).
3. Android native modül: kamera + OpenCV ArUco algılama, Wi-Fi bağlama, video hash (Android SDK kurulumu gerekiyor).
4. SQLite olay günlüğü + hash zinciri, PDF/JSON rapor ve paylaşım.
5. ESP32 için örnek firmware ve protokol dokümanı (Elektronik ekibine).
