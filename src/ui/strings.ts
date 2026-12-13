import type { BossId } from '../core/bosses';
import type { CombatModifier, NodeType, ShopItemKind } from '../core/map/types';
import type { Build, CardType, Lang, Rarity, TextSize } from '../core/Types';

export interface Strings {
  pageTitle: string;
  subtitle: string;
  play: string;
  howTo: string;
  settings: string;
  statistics: string;
  quit: string;
  signature: string;
  skipHint: string;
  guard: Record<'armor' | 'ward', string>;
  barrage: string;
  back: string;
  hint: string;
  quitTitle: string;
  quitText: string;
  paused: string;
  pausedHint: string;
  resume: string;
  menu: string;
  pause: string;
  cleared: (wave: number) => string;
  pick: string;
  rarity: Record<Rarity, string>;
  type: Record<CardType, string>;
  build: Record<Build, string>;
  owned: (count: number, max: number) => string;
  unlocks: string;
  next: (count: number, need: number) => string;
  complete: string;
  synergy: (build: string, need: number) => string;
  gameOver: string;
  newBest: string;
  finalScore: string;
  highestCombo: string;
  totalWords: string;
  accuracy: string;
  reachedWave: string;
  peakWpm: string;
  retry: string;
  runs: string;
  bestScore: string;
  bestWave: string;
  bestCombo: string;
  bosses: string;
  master: string;
  music: string;
  sfx: string;
  fullscreen: string;
  resolution: string;
  resolutions: { full: string; medium: string; low: string };
  language: string;
  textSize: string;
  sizes: Record<TextSize, string>;
  screenShake: string;
  reducedMotion: string;
  on: string;
  off: string;
  health: string;
  shield: string;
  wave: string;
  score: string;
  combo: string;
  weakness: (letters: string) => string;
  waveNames: readonly string[];
  unlock: string;
  soundOn: string;
  soundOff: string;
  continueRun: string;
  newRun: string;
  confirmNew: string;
  floor: (floor: number, total: number) => string;
  floorLabel: string;
  gold: string;
  deck: string;
  relics: string;
  emptyDeck: string;
  upgraded: string;
  nodes: Record<NodeType, readonly [string, string]>;
  mapHint: string;
  you: string;
  rewardTitle: string;
  rewardElite: string;
  goldGain: (amount: number) => string;
  relicGain: (name: string) => string;
  skip: string;
  restHeal: (amount: number) => string;
  restUpgrade: string;
  restRemove: string;
  restHint: string;
  buy: string;
  sold: string;
  price: (amount: number) => string;
  heal: (amount: number) => string;
  kinds: Record<ShopItemKind, string>;
  leave: string;
  pickUpgrade: string;
  pickRemove: string;
  cancel: string;
  continue: string;
  takeAll: string;
  unavailable: string;
  victory: string;
  victoryText: (boss: string) => string;
  elite: string;
  modifiers: Record<CombatModifier, string>;
  waveOf: (wave: number, total: number) => string;
  bossNext: string;
  /** Boss başına 2. ve 3. evre duyurusu. */
  bossPhases: Record<BossId, readonly (readonly [string, string])[]>;
  floorCleared: (act: string) => string;
  nextFloor: string;
  tree: string;
  treeStates: Record<'unlocked' | 'available' | 'locked', string>;
  treeCost: (gold: number) => string;
  sealNeed: (count: number) => string;
  branchInfo: (owned: number, total: number) => string;
  treeHint: string;
  zoomIn: string;
  zoomOut: string;
  zoomFit: string;
  howSections: readonly (readonly [string, string])[];
}

export const STRINGS: Record<Lang, Strings> = {
  tr: {
    pageTitle: 'SLAY THE WORDS! — Roguelike Kelime Savunması',
    subtitle: 'Hatalarından Beslenen ROGUELIKE Kelime Savunması',
    play: 'OYNA',
    howTo: 'Nasıl Oynanır',
    settings: 'Ayarlar',
    statistics: 'İstatistikler',
    quit: 'Çıkış',
    signature: 'Bir ErenosS yapımı.',
    skipHint: 'Geçmek için tıkla ya da Enter',
    guard: { armor: 'ZIRH', ward: 'BÜYÜ KALKANI' },
    barrage: 'Ok salvosu!',
    back: 'Geri',
    hint: '↑ ↓ ile gez · Enter ile seç · Türkçe klavye önerilir',
    quitTitle: 'Görüşmek Üzere',
    quitText: 'Tarayıcı bu sekmeyi oyunun kapatmasına izin vermiyorsa sekmeyi elle kapatabilirsin.',
    paused: 'Duraklatıldı',
    pausedHint: 'Devam etmek için ESC.',
    resume: 'Devam Et',
    menu: 'Ana Menü',
    pause: 'Duraklat',
    cleared: (wave) => `Act ${wave} Temizlendi`,
    pick: 'Bir kart seç · 1 2 3 veya ← → ve Enter',
    rarity: { COMMON: 'SIRADAN', RARE: 'NADİR', CURSED: 'LANETLİ' },
    type: { offense: 'Saldırı', defense: 'Savunma', utility: 'Destek' },
    build: { speed: 'Hız', accuracy: 'İsabet', combo: 'Kombo', survival: 'Hayatta Kalma' },
    owned: (count, max) => `Sahip: ${count}/${max}`,
    unlocks: 'Sinerji açılır:',
    next: (count, need) => `Sinerji ${count}/${need}:`,
    complete: 'Sinerji tamamlandı',
    synergy: (build, need) => `Sinerji: ${build} ${need}`,
    gameOver: 'Parşömen Düştü',
    newBest: 'Yeni rekor!',
    finalScore: 'Final skoru',
    highestCombo: 'En yüksek kombo',
    totalWords: 'Yazılan kelime',
    accuracy: 'İsabet',
    reachedWave: 'Ulaşılan Act',
    peakWpm: 'En yüksek WPM',
    retry: 'Tekrar Dene',
    runs: 'Oynanan oyun',
    bestScore: 'En iyi skor',
    bestWave: 'En yüksek Act',
    bestCombo: 'En iyi kombo',
    bosses: 'Yenilen boss',
    master: 'Ana ses',
    music: 'Müzik',
    sfx: 'Efektler',
    fullscreen: 'Tam ekran',
    resolution: 'Çizim çözünürlüğü',
    resolutions: { full: 'Tam', medium: 'Orta', low: 'Düşük' },
    language: 'Dil',
    textSize: 'Yazı boyutu',
    sizes: { small: 'Küçük', medium: 'Orta', large: 'Büyük' },
    screenShake: 'Ekran sarsıntısı',
    reducedMotion: 'Azaltılmış hareket',
    on: 'Açık',
    off: 'Kapalı',
    health: 'CAN',
    shield: 'KALKAN',
    wave: 'ACT',
    score: 'SKOR',
    combo: 'KOMBO',
    weakness: (letters) => `ZAYIFLIK TESPİT EDİLDİ: ${letters}`,
    waveNames: ['Mürekkep Akını', 'Parşömen Fırtınası', 'Rün Seli', 'Harf Kuşatması'],
    unlock: 'ESC: kilidi boz',
    soundOn: 'Sesi kapat',
    soundOff: 'Sesi aç',
    howSections: [
      ['Kelimeleri yaz', 'Bir kelimenin ilk harfine bas: hatta en yakın uygun kelime kilitlenir. Kalan harfleri sırayla yaz. ESC kilidi bırakır.'],
      ['Hatalar', 'Yanlış harf komboyu sıfırlar; silmeye gerek yoktur. Zorlandığın harfler kaydedilir.'],
      ['Kombo', 'Art arda doğru harfler komboyu büyütür ve skoru artırır. 10 ve 25 komboda ritim yoğunlaşır.'],
      ['Harita', 'Aşağıdan yukarıya ilerle ve yolunu seç. Savaşlar kart ve altın verir; kamp, dükkân, olay ve hazine seni güçlendirir. Her Act bir haritadır; en üstte dalgalar ve boss bekler. Boss yenilince sonraki Act\'e geçilir.'],
      ['Kartlar', 'Savaş sonunda üç karttan birini seç (1 2 3) ya da geç. Aynı yapıdan farklı kartlar sinerji açar.'],
      ['İlerleyiş', 'Bariyere ulaşan kelime can götürür. Her Act\'in boss\'u en zayıf harflerinden saldırır; altın kelimeleri 2 hasar verir, kaçarlarsa iyileşir.'],
      ['Hızlı ve hatasız', 'Hızlı kelime: harf başına en çok 0,28 sn. Hatasız kelime: o kelimede hiç yanlış tuş yok.'],
    ],
    tree: 'Kart Ağacı',
    treeStates: { unlocked: 'Destende', available: 'Bu dalı güçlendirir', locked: 'Dal henüz açılmadı' },
    treeCost: (gold) => `Dükkânda ${gold} altın · savaş ödülünde bedava`,
    sealNeed: (count) => `Bu daldan ${count} farklı kart gerekir`,
    branchInfo: (owned, total) => `${total} karttan ${owned} tanesi destende.`,
    treeHint: 'Sürükle ya da kaydır · Ctrl + tekerlek yakınlaştırır · ok tuşları gezinir · ESC geri',
    zoomIn: 'Yakınlaştır',
    zoomOut: 'Uzaklaştır',
    zoomFit: 'Sığdır',
    continueRun: 'Devam Et',
    newRun: 'Yeni Run',
    confirmNew: 'Kayıt silinsin mi?',
    floor: (floor, total) => `Adım ${floor} / ${total}`,
    floorLabel: 'İlerleme',
    gold: 'Altın',
    deck: 'Deste',
    relics: 'Relicler',
    emptyDeck: 'Henüz kartın yok.',
    upgraded: 'Geliştirildi',
    nodes: {
      start: ['Başlangıç', 'Yolculuğun başladığı yer.'],
      combat: ['Savaş', 'Kelime akınını durdur. Ödül: altın ve kart.'],
      elite: ['Elit Savaş', 'Tehlikeli bir düşman seni bekliyor. Daha yüksek ödül, daha yüksek risk.'],
      rest: ['Kamp Ateşi', 'Soluklan: iyileş, kart geliştir ya da çıkar.'],
      shop: ['Dükkân', 'Altınını kart, relic ve hizmetlere harca.'],
      event: ['Olay', 'Bilinmeyen bir karşılaşma. Seçimin sonuç doğurur.'],
      treasure: ['Hazine', 'Değerli bir ganimet seni bekliyor.'],
      boss: ['Boss', 'Bölümün efendisi. Zayıf harflerinden saldırır.'],
    },
    mapHint: 'Parlayan düğümlerden birini seç · ok tuşları ve Enter · ESC menü',
    you: 'Buradasın',
    rewardTitle: 'Zafer Ganimeti',
    rewardElite: 'Elit Ganimeti',
    goldGain: (amount) => `+${amount} altın`,
    relicGain: (name) => `Yeni relic: ${name}`,
    skip: 'Kart alma',
    restHeal: (amount) => `İyileş (+${amount} can)`,
    restUpgrade: 'Kart Geliştir',
    restRemove: 'Kart Çıkar',
    restHint: 'Yalnızca birini seçebilirsin.',
    buy: 'Satın al',
    sold: 'Satıldı',
    price: (amount) => `${amount} altın`,
    heal: (amount) => `+${amount} can`,
    kinds: { card: 'Kart', relic: 'Relic', heal: 'Şifa', remove: 'Kart çıkarma', upgrade: 'Kart geliştirme' },
    leave: 'Ayrıl',
    pickUpgrade: 'Geliştirilecek kartı seç',
    pickRemove: 'Çıkarılacak kartı seç',
    cancel: 'Vazgeç',
    continue: 'Haritaya Dön',
    takeAll: 'Hepsini Al',
    unavailable: 'Şu an mümkün değil',
    victory: 'Tüm Act\'ler Fethedildi',
    victoryText: (boss) => `${boss} yenildi.`,
    elite: 'Elit Düşman',
    modifiers: { swift: 'Kelimeler daha hızlı', tomes: 'Kelimeler daha uzun', inkfog: 'Mürekkep sisi' },
    waveOf: (wave, total) => `Dalga ${wave}/${total}`,
    bossNext: 'Ardından boss geliyor',
    bossPhases: {
      commander: [
        ['Zırh Kuşandı', 'Zırhı kırmadan canı azalmaz; her 5 hatan onu iyileştirir.'],
        ['Son Direniş', 'Daha kalın zırh, daha sık saldırı.'],
      ],
      huntsman: [
        ['Av Başladı', 'Salvolar kalabalıklaştı; her 5 hatan onu iyileştirir.'],
        ['Son Ok', 'Daha hızlı atış yapıyor.'],
      ],
      overlord: [
        ['Büyü Kalkanı', 'Uzun büyü sözlerini yazarak kalkanı kır.'],
        ['Son Büyü', 'Kalkan yenilendi; sonrasında sözler ikişer gelir.'],
      ],
    },
    floorCleared: (floor) => `Act ${floor} Tamamlandı`,
    nextFloor: 'Sonraki Act',
  },
  en: {
    pageTitle: 'SLAY THE WORDS! — Roguelike Typing Defense',
    subtitle: 'A Roguelike Word Defense That Feeds on Your Mistakes',
    play: 'PLAY',
    howTo: 'How to Play',
    settings: 'Settings',
    statistics: 'Statistics',
    quit: 'Quit',
    signature: 'An ErenosS production.',
    skipHint: 'Click or press Enter to skip',
    guard: { armor: 'ARMOR', ward: 'ARCANE WARD' },
    barrage: 'Arrow volley!',
    back: 'Back',
    hint: '↑ ↓ to move · Enter to select',
    quitTitle: 'Until Next Time',
    quitText: 'If your browser does not let the game close this tab, you can close it yourself.',
    paused: 'Paused',
    pausedHint: 'Press ESC to continue.',
    resume: 'Resume',
    menu: 'Main Menu',
    pause: 'Pause',
    cleared: (wave) => `Act ${wave} Cleared`,
    pick: 'Choose a card · 1 2 3 or ← → and Enter',
    rarity: { COMMON: 'COMMON', RARE: 'RARE', CURSED: 'CURSED' },
    type: { offense: 'Offense', defense: 'Defense', utility: 'Utility' },
    build: { speed: 'Speed', accuracy: 'Accuracy', combo: 'Combo', survival: 'Survival' },
    owned: (count, max) => `Owned: ${count}/${max}`,
    unlocks: 'Unlocks synergy:',
    next: (count, need) => `Synergy ${count}/${need}:`,
    complete: 'Synergy complete',
    synergy: (build, need) => `Synergy: ${build} ${need}`,
    gameOver: 'The Parchment Has Fallen',
    newBest: 'New best!',
    finalScore: 'Final score',
    highestCombo: 'Highest combo',
    totalWords: 'Words typed',
    accuracy: 'Accuracy',
    reachedWave: 'Reached act',
    peakWpm: 'Peak WPM',
    retry: 'Retry',
    runs: 'Runs played',
    bestScore: 'Best score',
    bestWave: 'Highest act',
    bestCombo: 'Best combo',
    bosses: 'Bosses defeated',
    master: 'Master volume',
    music: 'Music volume',
    sfx: 'SFX volume',
    fullscreen: 'Fullscreen',
    resolution: 'Render resolution',
    resolutions: { full: 'Full', medium: 'Medium', low: 'Low' },
    language: 'Language',
    textSize: 'Text size',
    sizes: { small: 'Small', medium: 'Medium', large: 'Large' },
    screenShake: 'Screen shake',
    reducedMotion: 'Reduced motion',
    on: 'On',
    off: 'Off',
    health: 'HEALTH',
    shield: 'SHIELD',
    wave: 'ACT',
    score: 'SCORE',
    combo: 'COMBO',
    weakness: (letters) => `WEAKNESS DETECTED: ${letters}`,
    waveNames: ['Ink Raid', 'Parchment Storm', 'Rune Flood', 'Letter Siege'],
    unlock: 'ESC: release lock',
    soundOn: 'Mute',
    soundOff: 'Unmute',
    howSections: [
      ['Type the words', 'Press a first letter: the matching word closest to the line is locked. Type the rest in order. ESC releases the lock.'],
      ['Mistakes', 'A wrong key resets your combo; no backspace needed. The letters you struggle with are remembered.'],
      ['Combo', 'Consecutive correct keys grow the combo and your score. The rhythm intensifies at 10 and 25.'],
      ['The map', 'Climb from bottom to top and choose your route. Fights give cards and gold; camps, shops, events and treasure make you stronger. Each act is a map; waves and a boss wait at the top. Beating the boss opens the next act.'],
      ['Cards', 'After a fight pick one of three cards (1 2 3) or skip. Different cards of the same build unlock synergies.'],
      ['Progress', 'Words that reach the barrier cost health. Every act boss attacks your weakest letters; its gold words deal 2 damage but heal it if they escape.'],
      ['Fast and flawless', 'Fast word: at most 0.28 s per letter. Flawless word: no wrong key on that word.'],
    ],
    tree: 'Card Tree',
    treeStates: { unlocked: 'In your deck', available: 'Strengthens this branch', locked: 'Branch not started' },
    treeCost: (gold) => `${gold} gold in shops · free as a fight reward`,
    sealNeed: (count) => `Needs ${count} different cards from this branch`,
    branchInfo: (owned, total) => `${owned} of ${total} cards are in your deck.`,
    treeHint: 'Drag or scroll · Ctrl + wheel zooms · arrows move · ESC back',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    zoomFit: 'Fit',
    continueRun: 'Continue',
    newRun: 'New Run',
    confirmNew: 'Discard saved run?',
    floor: (floor, total) => `Step ${floor} / ${total}`,
    floorLabel: 'Progress',
    gold: 'Gold',
    deck: 'Deck',
    relics: 'Relics',
    emptyDeck: 'You have no cards yet.',
    upgraded: 'Upgraded',
    nodes: {
      start: ['Start', 'Where the journey begins.'],
      combat: ['Combat', 'Stop the word raid. Reward: gold and a card.'],
      elite: ['Elite Combat', 'A dangerous foe awaits. Greater reward, greater risk.'],
      rest: ['Campfire', 'Catch your breath: heal, upgrade or remove a card.'],
      shop: ['Shop', 'Spend gold on cards, relics and services.'],
      event: ['Event', 'An unknown encounter. Your choice has consequences.'],
      treasure: ['Treasure', 'Precious loot awaits.'],
      boss: ['Boss', 'The master of this act. It attacks your weak letters.'],
    },
    mapHint: 'Pick a glowing node · arrows and Enter · ESC for menu',
    you: 'You are here',
    rewardTitle: 'Spoils of Victory',
    rewardElite: 'Elite Spoils',
    goldGain: (amount) => `+${amount} gold`,
    relicGain: (name) => `New relic: ${name}`,
    skip: 'Skip card',
    restHeal: (amount) => `Heal (+${amount})`,
    restUpgrade: 'Upgrade a Card',
    restRemove: 'Remove a Card',
    restHint: 'You may pick only one.',
    buy: 'Buy',
    sold: 'Sold',
    price: (amount) => `${amount} gold`,
    heal: (amount) => `+${amount} health`,
    kinds: { card: 'Card', relic: 'Relic', heal: 'Healing', remove: 'Card removal', upgrade: 'Card upgrade' },
    leave: 'Leave',
    pickUpgrade: 'Choose a card to upgrade',
    pickRemove: 'Choose a card to remove',
    cancel: 'Cancel',
    continue: 'Back to Map',
    takeAll: 'Take All',
    unavailable: 'Not possible now',
    victory: 'Every Act Conquered',
    victoryText: (boss) => `${boss} is defeated.`,
    elite: 'Elite Foe',
    modifiers: { swift: 'Faster words', tomes: 'Longer words', inkfog: 'Ink fog' },
    waveOf: (wave, total) => `Wave ${wave}/${total}`,
    bossNext: 'The boss comes next',
    bossPhases: {
      commander: [
        ['Armor Up', 'Break the armor to harm him; every 5 mistakes heal him.'],
        ['Last Stand', 'Thicker armor, faster attacks.'],
      ],
      huntsman: [
        ['The Hunt Begins', 'Volleys grow larger; every 5 mistakes heal him.'],
        ['The Last Arrow', 'He shoots faster now.'],
      ],
      overlord: [
        ['Arcane Ward', 'Type the long incantations to break the ward.'],
        ['The Final Spell', 'The ward returns; after it, words come in pairs.'],
      ],
    },
    floorCleared: (floor) => `Act ${floor} Complete`,
    nextFloor: 'Next Act',
  },
};
