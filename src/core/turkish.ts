import type { Lang } from './Types';

const ALPHABETS: Record<Lang, string> = {
  tr: 'abcçdefgğhıijklmnoöpqrsştuüvwxyz',
  en: 'abcdefghijklmnopqrstuvwxyz',
};

export const upper = (text: string, lang: Lang): string =>
  text.toLocaleUpperCase(lang === 'tr' ? 'tr-TR' : 'en-US');

/** Tuş seçili dilde bir harfse küçük hâlini, değilse null döndürür. */
export function toLetter(key: string, lang: Lang): string | null {
  const normalized = key.normalize('NFC');
  if (normalized.length !== 1) return null;
  // İngilizce modda Türkçe klavyedeki ı/İ tuşları da "i" sayılır.
  const lower = lang === 'tr'
    ? normalized.toLocaleLowerCase('tr-TR')
    : normalized.replace(/[ıİ]/, 'i').toLocaleLowerCase('en-US');
  return ALPHABETS[lang].includes(lower) ? lower : null;
}

/** Kayıtlı tercih yokken kullanılacak dil: tarayıcı dili Türkçe ise TR, değilse EN. */
export const detectLang = (language: string | undefined): Lang =>
  language?.toLowerCase().startsWith('tr') ? 'tr' : 'en';
