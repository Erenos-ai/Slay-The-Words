# SLAY THE WORDS!

**Yazarak savunma yapılan, roguelike bir kelime oyunu.**
*A roguelike typing-defense game. Type the words before they reach your line.*

Kart toplayarak kendi build'ini kurduğun roguelike yapısını, hızlı yazma mekaniğiyle birleştirir. Kelimeler sağdan sola doğru ilerler; sen onları yazarak savunma hattının önünde yok edersin. Her savaştan sonra yeni kartlar seçip kendi build'ini şekillendirirsin.

> 📸 Ekran görüntüleri / GIF buraya eklenecek: `docs/` klasörüne koyup `![Savaş](docs/savas.png)` şeklinde bağlayabilirsin.

## Özellikler

- **Yazarak savaş:** Kelime kilitleme, her doğru harfte geri itme (knockback), kombo sistemi. Yanlış harf kombonu sıfırlar.
- **Roguelike harita:** Tohumlu (seed) harita; savaş, elit, dinlenme, dükkân, olay, hazine ve boss düğümleri.
- **Kart sistemi:** Common / Rare / Cursed kartlar, geliştirmeler, relic'ler ve aynı yapıdan kartlarla açılan sinerjiler.
- **Zayıflık Avcısı:** Oyun, hata yaptığın ve geciktiğin harfleri run boyunca kaydeder. Act sonu boss'u doğrudan en zayıf harflerini içeren kelimelerle saldırır.
- **Üç farklı boss:** Demir Komutan, Kızıl Avcı, Gizem Efendisi; her birinin kendi evreleri var.
- **Prosedürel ses:** Hiç ses dosyası yok. Tüm müzik ve efektler Web Audio API ile gerçek zamanlı üretilir; kombo yükseldikçe müzik katmanları artar.
- **TR / EN:** Arayüz, kart metinleri ve kelime havuzu birlikte değişir. Türkçe karakter kurallarına (`İ/ı`) dikkat edilmiştir.
- **Kalıcılık:** Ayarlar, istatistikler ve run kaydı `localStorage`'da tutulur.

## Teknik Özet

| | |
|---|---|
| Dil | TypeScript (`strict`, `any` yok) |
| Render | HTML5 Canvas 2D |
| Ses | Saf Web Audio API |
| Build | Vite |
| Masaüstü | Electron (Windows, portable exe) |
| Bağımlılık | Çalışma zamanında **sıfır** |

**Mimari:** `GameEngine`, `Renderer`, `SoundEngine`, `WeaknessTracker` ve `ModifierBus` birbirinden ayrıdır. Kart efektleri oyun döngüsüne `if/else` ile gömülmez; kartlar `onKeyHit`, `onKeyMiss`, `onWordComplete`, `onWaveStart`, `onWordSpawn`, `onTick` hook'larına abone olur. Böylece yeni kart eklemek ana döngüye dokunmayı gerektirmez. Sabit `dt` ile 60 FPS döngü, harita üretimi ve kelime seçimi için testler mevcuttur.

```
src/
  core/      oyun mantığı: motor, kartlar, harita, run, zayıflık takibi
  render/    Canvas çizimi (sahne, asker, boss, efektler)
  audio/     SoundEngine
  ui/        DOM arayüzü, menüler, harita ekranı
tests/       harita, kelime ve act testleri
electron/    masaüstü sürümü
```

## Çalıştırma

```bash
npm install
npm run dev        # geliştirme sunucusu
npm test           # testler
npm run build      # tip kontrolü + üretim build'i
npm run desktop    # Electron penceresinde aç
npm run dist       # Windows portable exe (release/ klasörüne)
```

## Oyna

🎮 *itch.io linki yayınlanınca buraya eklenecek.*

## Sürümler

Sürüm geçmişi [Releases](../../releases) sayfasındadır. Güncel sürüm: **v0.1.0**

## Yol Haritası

- [ ] Web sürümünü itch.io'da yayınlamak
- [ ] Savaş motoru ve kart etkileri için testler
- [ ] Yeni Act'ler, kartlar ve boss'lar
- [ ] Geri bildirime göre denge ayarları

---

Bir **ErenosS** yapımı.
