import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadSettings } from '../src/core/Storage.ts';

function settingsFor(language: string, stored: Record<string, string> = {}): string {
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { language } });
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (key: string) => stored[key] ?? null } });
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { matchMedia: () => ({ matches: false }) } });
  return loadSettings().lang;
}

test('kayıt yoksa dil tarayıcıdan seçilir', () => {
  assert.equal(settingsFor('tr'), 'tr');
  assert.equal(settingsFor('tr-TR'), 'tr');
  assert.equal(settingsFor('en-US'), 'en');
  assert.equal(settingsFor('de-DE'), 'en');
});

test('kayıtlı dil tarayıcı dilinden önce gelir', () => {
  assert.equal(settingsFor('tr-TR', { 'slay-the-words:settings': '{"lang":"en"}' }), 'en');
  assert.equal(settingsFor('en-US', { 'slay-the-words:settings': '{"lang":"tr"}' }), 'tr');
  assert.equal(settingsFor('en-US', { 'slay-the-words:lang': 'tr' }), 'tr');
});
