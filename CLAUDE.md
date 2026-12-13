# SLAY THE WORDS! — Roguelike Typing Defense

## Proje Özeti
Tarayıcı tabanlı, yüksek tempolu bir roguelike kelime savunma oyunu. Oyuncu, ekranın sağ kenarından doğup soldaki Savunma Hattına doğru ilerleyen kelimeleri yazarak üssünü korur. Kazanılan her savaşın sonunda 3 rastgele güçlendirme/lanet kartından birini seçerek kendi build'ini kurar. Her Act'in sonunda, oyuncunun önceki savaşlardaki hata ve gecikme verilerini analiz ederek doğrudan zayıf harflerinden saldıran o Act'in boss'u ortaya çıkar. Tüm sesler Web Audio API ile prosedürel olarak üretilir. Oyun adı her yerde `SLAY THE WORDS!` olarak yazılır. Menüde TR / EN dil seçimi vardır; dil arayüzü, kart metinlerini ve kelime havuzunu birlikte değiştirir. Varsayılan dil EN'dir; kayıtlı tercih yoksa `navigator.language` `tr` ile başlıyorsa TR seçilir.

## Teknoloji ve Mimari Kurallar
- **Stack:** Vite + TypeScript + HTML5 Canvas (2D) + Saf Web Audio API.
- **Sıfır Çalışma Zamanı Bağımlılığı:** React, Phaser, PixiJS veya harici ses/animasyon kütüphaneleri EKLEME. Tek dış kaynak Google Fonts'tur (`Cinzel` 700/900, `JetBrains Mono` 600/800); yazı tipi yüklenmezse oyun yedek fontlarla çalışmalıdır.
- **Modülerlik:** `GameEngine`, `Renderer`, `SoundEngine`, `WeaknessTracker` ve `ModifierBus` birbirinden kesin çizgilerle ayrılmalıdır. Görsel parçalar `src/render/` (`Background`, `Quill`, `WordEntity`, `Effects`), DOM arayüzü `src/ui/` (`UIManager`, `Hud`) altındadır. Render dosyası oyun mantığını değiştirmemelidir.
- **Tip Güvenliği:** `strict: true` TypeScript kurallarına uy; `any` kullanma.
- **Performans:** 60 FPS `requestAnimationFrame` döngüsü sabit `dt` (delta time, max 0.05s clamp) ile çalışmalıdır.

## Temel Oyun Mekanikleri
1. **Hedef Kilitleme (Target Locking):**
   - Aktif hedef yoksa, oyuncunun bastığı harfle başlayan ve savunma hattına en yakın (en küçük `x` değerli, en tehlikeli) kelime kilitlenir.
   - Her doğru harfte kilitli kelime sağa doğru hafifçe geri itilir (mini knockback).
   - Kelime kilitlendikten sonra yalnızca o kelimenin sıradaki harfi kabul edilir.
   - `Escape` tuşu mevcut kilidi bozar.
   - `Backspace` gerekmez; yanlış harf tuşlandığında kombo sıfırlanır, glitch sesi çalar ve `WeaknessTracker` bu hatayı kaydeder.
   - **Yatay akış ve şeritler:** Kelimeler yalnızca sola doğru hareket eder (`vx < 0`); savunma hattı `x = 140px`'tedir. Oyun alanı görünmez yatay şeritlere bölünür; yeni kelime sağ bölgesi müsait bir şeride yerleşir ve aynı şeritteki kartlar üst üste binmez.
   - Dünya yüksekliği sabittir (720), genişlik pencere oranına göre 960–1600 arasında değişir. Zorluk, hızla değil hatta varış süresiyle ayarlanır.
2. **Türkçe Karakter Hassasiyeti:**
   - TR modunda klavye girdisi ve kelime eşleştirmesi her zaman `locale: 'tr-TR'` kurallarıyla (`toLocaleLowerCase('tr-TR')`) yapılır (`I`/`ı` ve `İ`/`i` karışıklığı olmamalıdır). EN modunda `en-US` kuralları kullanılır ve `ı`/`İ` tuşları `i` sayılır.
3. **Roguelike Kart Sistemi (`ModifierBus`):**
   - Kart efektleri ana döngüye `if/else` olarak gömülmez.
   - Kartlar şu hook'lara abone olur: `onKeyHit`, `onKeyMiss`, `onWordComplete`, `onWaveStart`, `onWordSpawn`, `onTick`.
   - Kart nadirlikleri: `COMMON`, `RARE`, `CURSED` (güçlü avantaj + belirgin risk).
4. **Zayıflık Avcısı (`WeaknessTracker` & Boss):**
   - Run boyunca her harf için `errorCount`, `hitCount` ve ortalama tepki süresi (`avgLatencyMs`) ile ikili harf geçişleri (bigrams) kaydedilir.
   - `getWeaknessScore(char)` formülü ile oyuncunun en zayıf harfleri sıralanır.
   - Haritanın en üstündeki düğümde Boss sahneye çıkar. Boss'un can barı vardır ve art arda gönderdiği kelimeler, kelime havuzundan oyuncunun en zayıf harflerini en yüksek oranda içeren kelimelerden dinamik olarak seçilir.
   - Boss dalgasında arayüz kızıl/tehdit tonlarına döner (bordo zemin, kızıl bariyer) ve oyuncuya hangi zayıf harflerin hedeflendiği kısaca gösterilir (ör. *"ZAYIFLIK TESPİT EDİLDİ: Ğ, Ş, R"*).
5. **Reaktif Ses Motoru (`SoundEngine`):**
   - Harici `.mp3`/`.wav` dosyası KULLANMA.
   - İlk kullanıcı etkileşiminde `AudioContext` başlatılır.
   - Doğru tuş vuruşları C Minor Pentatonik gamda komboya göre tizleşen kısa synth notaları üretir.
   - Kelime tamamlandığında yumuşak bir akor/patlama sesi çalar.
   - Kombo >= 10 olduğunda düşük frekanslı ritmik bir bas nabzı, Kombo >= 25 olduğunda hafif hi-hat/arpej katmanı eklenir.
   - Hata yapıldığında kısa bir white-noise / detuned glitch sesi çalar ve dinamik katmanlar düşer.
   - Üst köşede her zaman bir Sessize Al (Mute) butonu bulunur.

## Görsel Estetik ve Game Feel
Stil: dark fantasy roguelike, parşömen dokunuşlarıyla. Kelime okunabilirliği her şeyden önce gelir.

- **Palet:** Antrasit/kahve zemin (`#15110F`), bordo (`#6E1423`), eskitilmiş altın (`#C29A45`), kemik beyazı (`#F1E9D6`), soluk zeytin (`#56673A`).
- **Kelime Kartları:** Koyu zemin üzerinde kemik beyazı taşlar, koyu mürekkep harf. Yazılan harf zeytin mühür, sıradaki harf büyütülmüş kızıl. Boss kelimeleri bordo, mühürlü kelimeler altın kenarlı.
- **Sahne:** Doku, mum ışığı, vinyet, süzülen altın tozu; `x = 140px`'te altın rün bariyeri (yaklaşan kelimede kızıl nabız); solda rün çemberli divit.
- **Erişilebilirlik:** Yazı boyutu, ekran sarsıntısı ve azaltılmış hareket ayarları her yeni efektte dikkate alınır.

## Menüler ve Kalıcılık
- Ana menü (tek dikey sütun): Devam Et (kayıt varsa), Oyna / Yeni Run, Nasıl Oynanır, Kart Ağacı, İstatistikler, Ayarlar, Çıkış; sağ altta "Bir ErenosS yapımı." imzası. Yapımcılar sayfası yoktur. Sahne `src/render/MenuScene.ts`. Pause: Devam, Ayarlar, Ana Menü. Fare ve klavye (↑ ↓ ← →, Enter, ESC, 1–3) birlikte çalışır.
- `ESC` oyunda kilit varsa kilidi bozar, yoksa duraklatır.
- Ayarlar ve istatistikler `src/core/Storage.ts` üzerinden `localStorage`'a yazılır.
- Tüm arayüz metinleri `src/ui/strings.ts`'tedir (kart ve sinerji metinleri tanımlarının yanında, iki dilli).

## Kartlar, Yapılar ve Boss
- Her kartın nadirliği, türü (`offense`/`defense`/`utility`) ve yapısı (`speed`/`accuracy`/`combo`/`survival`) vardır.
- Sinerji: aynı yapıdan 2 ve 3 **farklı** kart (`src/core/Synergies.ts`); `ModifierBus` hook'larıyla çalışır.
- `onWordComplete` skor eklenmeden önce tetiklenir; `ctx.score` değiştirilebilir, `flawless` ve `fast` (harf başına ≤ 0,28 sn) bilgisi taşır.
- Boss'un altın "mühürlü" kelimesi 2 hasar verir; kaçarsa boss 2 can toplar.
- Ödül ekranı üç kartlık yelpazedir (`src/ui/CardFan.ts`).

## Roguelike Harita ve Run
- Akış: Play → harita → düğüm → karşılaşma → harita → ... → boss → Victory. Eski sonsuz dalga döngüsü yoktur; savaşlar kısa dalgalardan oluşur.
- Düğümler: `combat`, `elite`, `rest`, `shop`, `event`, `treasure`, `boss`. Harita tohumludur (aynı seed = aynı harita).
- Tüm denge ve olasılıklar `src/core/map/config.ts`'tedir. Üretim `src/core/map/generate.ts`, kurallar `validateMap`.
- Run mantığı `src/core/run/` (`Run`, `acts`, `events`, `save`); savaşı `GameEngine` yürütür. UI (`MapScreen`, `encounters`) kural içermez.
- Kartlar `Cards.ts`, geliştirmeleri `Upgrades.ts`, relicler `Relics.ts`; hepsi `ModifierBus` hook'larını kullanır.
- Kayıt `slay-the-words:run` anahtarındadır. Savaş ortasında çıkılırsa Continue savaşı baştan başlatır. Yenilgi ve zaferde silinir.
- Yeni Act: `acts.ts`'e kayıt (ad, bölümler, boss, tema) + `config.ts` `FLOORS`'a zorluk + yeni `ThemeId` için `render/Scenery.ts`, `render/Soldier.ts`, `ui/icons.ts`. `actId`'siz olaylar her Act'te çıkar.

## Katlar, Dalgalar ve Askerler
- Act = bir harita (kodda `stage`). Haritadaki sıra "Adım" diye adlandırılır. Boss yenilince Act özeti ve ödül, geçiş ekranı (`src/ui/ActTransition.ts`), ardından sonraki Act; son Act'te Victory.
- Güncel Act'in TEK kaynağı motorun `stage` değeridir: her yer `actForStage(stage)` okur; Act kimliği ayrıca saklanmaz. Can, deste, relic ve skor korunur.
- Savaşlar dalgalıdır (normal 2, elit 2, boss düğümü 3 + boss). Kartların "savaş başında" etkisi (`onWaveStart`) savaş başına bir kez çalışır.
- Kat sayısı, kat zorluğu, kelime uzunluğu oranları, dalga payları ve boss minimum uzunluğu: `src/core/map/config.ts` (`FLOORS`, `LENGTH_BUCKETS`, `WAVES`, `BOSS_MIN_LENGTH`).
- Kelime seçimi `src/core/wordPicker.ts`'tedir. **Boss kelimeleri asla 5 harften kısa olmaz.**
- Her kelimeyi bir asker taşır (`infantry`, `fast`, `armored`, `elite`; boss'unki `herald`). Çizim `src/render/Soldier.ts`; asker kelimeyi örtmez.
- Boss türleri ve evreleri `src/core/bosses.ts` (Demir Komutan: zırh; Kızıl Avcı: uyarılı ok salvosu; Gizem Efendisi: uzun sözlerle kırılan büyü kalkanı), çizimi `src/render/Boss.ts`. Boss savaşında en üst şerit kullanılmaz.
- Kart Ağacı (`src/ui/CardTree.ts`) salt görünümdür: yetenek puanı ya da satın alma yoktur. Menü, harita ve duraklatmadan açılır.

## Geliştirme ve Doğrulama Komutları
- Geliştirme sunucusu: `npm run dev`
- Harita ve kelime testleri: `npm test`
- Tip kontrolü ve build: `npm run build` (Her özellik sonrası mutlaka sıfır hata ile geçtiğini doğrula)
- Kod yazarken önce ilgili modülün tiplerini `src/core/Types.ts` içine ekle, sonra implementasyona geç.
## Masaüstü Sürümü (Windows)
- `npm run dist` → `release/` içinde taşınabilir exe + zip. `npm run desktop` derleyip pencerede açar. Pencere: `electron/main.cjs`; ikon: `node build/make-icon.mjs`.
- Electron yalnızca geliştirme bağımlılığıdır ve `43.9.2`'ye sabittir: 45.7.0 bu makinede (Akıllı Uygulama Denetimi açık) çizim sürecinde çöküyor. Yükseltmeden önce paketlenen exe'yi açıp dene.
- Kurulum dosyası (`npm run dist:setup`) Akıllı Uygulama Denetimi açık makinede üretilemez.
- Yeni sürüm: `package.json` `version` artır. `appId` ve `userData` klasör adı (`SlayTheWords`) değişmez; kayıtlar korunur.
