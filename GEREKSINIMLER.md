# Kurulması Gerekenler (Geliştirme Ortamı)

Bu bilgisayarda **zaten var**: Node 26, npm 11, Git 2.51, Python 3.13.
Aşağıdakiler **eksik** ve Faz 5'ten itibaren (native modül, `npx expo run:android`) gerekli.

## 1. Android Studio (zorunlu)

İndir: https://developer.android.com/studio

Kurulumdan sonra Android Studio → **More Actions → SDK Manager**:

- **SDK Platforms:** Android 15 (API 35) ve Android 16 (API 36)
- **SDK Tools** sekmesi (sağ altta "Show Package Details" işaretle):
  - Android SDK Build-Tools (en güncel 35.x / 36.x)
  - Android SDK Platform-Tools (`adb` buradan gelir)
  - **NDK (Side by side)** — React Native yeni mimari ve OpenCV için gerekli
  - **CMake**
  - Android SDK Command-line Tools (latest)

## 2. Java (JDK 17)

En kolayı Android Studio'nun içindeki JDK'yı kullanmak, ayrıca kurmana gerek yok:
`C:\Program Files\Android\Android Studio\jbr`

İstersen ayrı kurulum: https://adoptium.net → Temurin **17** (LTS).

## 3. Ortam değişkenleri

Windows → "Sistem ortam değişkenlerini düzenleyin" → Ortam Değişkenleri → **Kullanıcı değişkenleri**:

| Değişken | Değer |
|---|---|
| `ANDROID_HOME` | `C:\Users\nslzsn\AppData\Local\Android\Sdk` |
| `JAVA_HOME` | `C:\Program Files\Android\Android Studio\jbr` |

`Path`'e ekle:
- `%ANDROID_HOME%\platform-tools`
- `%ANDROID_HOME%\cmdline-tools\latest\bin`
- `%JAVA_HOME%\bin`

Lisansları kabul et (yeni bir terminalde):
```
sdkmanager --licenses
```

## 4. Proje klasörünü taşı (önemli)

Şu anki yol `C:\Users\nslzsn\Desktop\çdtp` içinde **"ç"** var. Gradle/CMake/Metro Windows'ta Türkçe karakterli ve uzun yollarda sık sık bozuluyor.
Projeyi kısa, ASCII bir yola taşı, örneğin:

```
C:\dev\cdtp
```

Taşıdıktan sonra `node_modules` klasörünü silip `npm install` çalıştır.

Ayrıca uzun yol desteğini aç (Yönetici PowerShell):
```
New-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" -Name LongPathsEnabled -Value 1 -PropertyType DWORD -Force
git config --global core.longpaths true
```

## 5. Android telefon

- Ayarlar → Telefon hakkında → **Yapım numarasına 7 kez dokun** (Geliştirici seçenekleri açılır)
- Geliştirici seçenekleri → **USB hata ayıklama** açık
- USB ile bağla, telefonda "bu bilgisayara güven" onayı ver
- Kontrol: `adb devices` telefonu listelemeli
- Android 8.0 (API 26) veya üstü olmalı

## 6. Python paketleri (yalnız marker PDF üretimi için)

```
pip install opencv-contrib-python reportlab
```

## Kontrol listesi

Yeni bir terminal açıp hepsinin çalıştığını doğrula:

```
java -version        # 17.x
adb version
echo %ANDROID_HOME%
sdkmanager --list_installed
```

Hepsi tamamsa bana haber ver, kaldığım yerden (Faz 1 iskeleti → Faz 2 çekirdek mantık) devam ederim.
