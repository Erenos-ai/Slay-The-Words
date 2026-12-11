// Olay düğümlerinin senaryoları. Yeni olay = listeye bir kayıt.
import type { Localized } from '../Types';

export type Effect =
  | { kind: 'gold'; amount: number }
  | { kind: 'hp'; amount: number }
  | { kind: 'maxHp'; amount: number }
  | { kind: 'card'; rare?: boolean }
  | { kind: 'relic' }
  | { kind: 'upgrade' }
  | { kind: 'remove' }
  /** Yarı yarıya: nadir kart ya da hiçbir şey. */
  | { kind: 'gamble' };

export interface EventChoice {
  label: Localized;
  effects: readonly Effect[];
}

export interface GameEventDef {
  id: string;
  /** Yoksa her Act'te çıkabilir. */
  actId?: string;
  title: Localized;
  story: Localized;
  choices: readonly EventChoice[];
}

const leave: EventChoice = { label: { tr: 'Yoluna devam et.', en: 'Walk on.' }, effects: [] };

export const EVENTS: readonly GameEventDef[] = [
  {
    id: 'scribe', actId: 'library',
    title: { tr: 'Yaşlı Katip', en: 'The Old Scribe' },
    story: {
      tr: 'Yıkılmış bir kütüphanenin içinde yaşlı bir katip buldun. Sana kayıp kelimelerin gücünü gösterebileceğini söylüyor.',
      en: 'Among fallen shelves you find an old scribe. They offer to show you the power of lost words.',
    },
    choices: [
      { label: { tr: 'Dersi al: 1 can ver, nadir kart kazan.', en: 'Take the lesson: lose 1 health, gain a rare card.' }, effects: [{ kind: 'hp', amount: -1 }, { kind: 'card', rare: true }] },
      { label: { tr: '40 altın ver: rastgele bir relic.', en: 'Pay 40 gold: a random relic.' }, effects: [{ kind: 'gold', amount: -40 }, { kind: 'relic' }] },
      leave,
    ],
  },
  {
    id: 'inkpool',
    title: { tr: 'Mürekkep Gölü', en: 'The Ink Pool' },
    story: {
      tr: 'Zeminde ağır ağır dalgalanan bir mürekkep birikintisi var. Yüzeyinde harfler yüzüp kayboluyor.',
      en: 'A pool of ink ripples across the floor. Letters surface and sink again.',
    },
    choices: [
      { label: { tr: 'Kalemini daldır: bir kart gelişir, 1 can kaybedersin.', en: 'Dip your quill: upgrade a card, lose 1 health.' }, effects: [{ kind: 'hp', amount: -1 }, { kind: 'upgrade' }] },
      { label: { tr: 'Yaralarını yıka: 2 can yenile, 25 altın ver.', en: 'Wash your wounds: heal 2 for 25 gold.' }, effects: [{ kind: 'gold', amount: -25 }, { kind: 'hp', amount: 2 }] },
      leave,
    ],
  },
  {
    id: 'chained',
    title: { tr: 'Zincirli Kitap', en: 'The Chained Tome' },
    story: {
      tr: 'Bir rahleye zincirlenmiş kitap kendi kendine sayfa çeviriyor ve adını fısıldıyor.',
      en: 'A tome chained to a lectern turns its own pages and whispers your name.',
    },
    choices: [
      { label: { tr: 'Zinciri kır: azami can -1, bir relic.', en: 'Break the chain: -1 max health, gain a relic.' }, effects: [{ kind: 'maxHp', amount: -1 }, { kind: 'relic' }] },
      { label: { tr: 'Bir sayfa kopar: yazı tura, nadir kart ya da hiç.', en: 'Tear a page: coin flip, a rare card or nothing.' }, effects: [{ kind: 'gamble' }] },
      leave,
    ],
  },
  {
    id: 'collector',
    title: { tr: 'Borç Tahsildarı', en: 'The Collector' },
    story: {
      tr: 'Kukuletalı biri gölgelerin arasından çıkıp kesesini sallıyor: "Kanın karşılığında altın."',
      en: 'A hooded figure steps from the shadows and shakes a purse: "Gold for your blood."',
    },
    choices: [
      { label: { tr: '2 can ver, 90 altın al.', en: 'Give 2 health, take 90 gold.' }, effects: [{ kind: 'hp', amount: -2 }, { kind: 'gold', amount: 90 }] },
      { label: { tr: 'Bir kartını sattır: kart gider, 45 altın.', en: 'Sell a card: lose it, gain 45 gold.' }, effects: [{ kind: 'remove' }, { kind: 'gold', amount: 45 }] },
      leave,
    ],
  },
  {
    id: 'candles',
    title: { tr: 'Mum Sunağı', en: 'The Candle Shrine' },
    story: {
      tr: 'Yarı erimiş yüzlerce mum, boş bir sunağın çevresinde hâlâ yanıyor.',
      en: 'Hundreds of half-melted candles still burn around an empty shrine.',
    },
    choices: [
      { label: { tr: '60 altın bağışla: azami can +1.', en: 'Offer 60 gold: +1 max health.' }, effects: [{ kind: 'gold', amount: -60 }, { kind: 'maxHp', amount: 1 }] },
      { label: { tr: 'Mumların yanında dinlen: 2 can yenile.', en: 'Rest by the candles: heal 2.' }, effects: [{ kind: 'hp', amount: 2 }] },
      leave,
    ],
  },
  {
    id: 'index', actId: 'library',
    title: { tr: 'Kayıp Dizin', en: 'The Lost Index' },
    story: {
      tr: 'Çekmeceleri devrilmiş dev bir katalog dolabı. İçinde işine yarayacak bir şeyler olabilir.',
      en: 'A vast card catalogue lies toppled, its drawers spilled. Something here may be useful.',
    },
    choices: [
      { label: { tr: 'Dikkatle ara: bir kart bul.', en: 'Search carefully: find a card.' }, effects: [{ kind: 'card' }] },
      { label: { tr: 'Çekmeceleri parçala: 35 altın, 1 can kaybı.', en: 'Smash the drawers: 35 gold, lose 1 health.' }, effects: [{ kind: 'hp', amount: -1 }, { kind: 'gold', amount: 35 }] },
      leave,
    ],
  },
  {
    id: 'mirror',
    title: { tr: 'Ters Ayna', en: 'The Backward Mirror' },
    story: {
      tr: 'Aynadaki yansıman senden daha hızlı yazıyor. Yer değiştirmeyi teklif ediyor.',
      en: 'Your reflection types faster than you do. It offers to trade.',
    },
    choices: [
      { label: { tr: 'Takas et: bir kartı bırak, nadir kart al.', en: 'Trade: give up a card, take a rare one.' }, effects: [{ kind: 'remove' }, { kind: 'card', rare: true }] },
      { label: { tr: 'Aynayı kır: 30 altın.', en: 'Shatter it: 30 gold.' }, effects: [{ kind: 'gold', amount: 30 }] },
      leave,
    ],
  },
];
