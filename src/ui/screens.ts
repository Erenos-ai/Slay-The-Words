import { roman } from '../core/run/acts';
import type { GameView, Lang, Settings, Statistics, TextSize } from '../core/Types';
import { button, element } from './dom';
import { STRINGS, type Strings } from './strings';

export type Page = 'root' | 'deck' | 'tree' | 'howto' | 'settings' | 'stats' | 'quit';

export interface ScreenContext {
  lang: Lang;
  settings: Settings;
  stats: () => Statistics;
  go(page: Page): void;
  /** Ayarı uygular ve kaydeder; `rerender` metinleri yeniler. */
  changed(rerender: boolean): void;
  fullscreen(): void;
}

function panel(title: string, className = ''): HTMLElement {
  const node = element('div', `panel ${className}`.trim());
  node.append(element('h2', '', title));
  return node;
}

function menuButton(key: string, className: string, label: string, onClick: () => void): HTMLButtonElement {
  const node = button(className, label, onClick);
  node.dataset.key = key;
  return node;
}

const back = (context: ScreenContext): HTMLButtonElement =>
  menuButton('back', 'btn secondary', STRINGS[context.lang].back, () => context.go('root'));

function table(rows: readonly (readonly [string, string])[]): HTMLElement {
  const list = element('dl', 'table');
  for (const [name, value] of rows) list.append(element('dt', '', name), element('dd', '', value));
  return list;
}

export interface MenuRun {
  hasSave: boolean;
  confirming: boolean;
  resume(): void;
  newRun(): void;
}

/** Tüm seçenekler tek sütunda; ilk sıradaki (varsa Devam Et) odaklanır. */
export function mainMenu(context: ScreenContext, run: MenuRun): HTMLElement {
  const text = STRINGS[context.lang];
  const menu = element('div', 'menu-box');
  const logo = element('h1', 'logo');
  // Logo İngilizce: tr-TR büyük harf kuralı uygulanmamalı.
  logo.lang = 'en';
  for (const line of ['SLAY', 'THE WORDS!']) {
    const span = element('span', '', line);
    span.dataset.text = line;
    logo.append(span);
  }
  const list = element('nav', 'menu-list');
  if (run.hasSave) list.append(menuButton('continue', 'btn menu', text.continueRun, () => run.resume()));
  list.append(menuButton('play', 'btn menu',
    run.confirming ? text.confirmNew : run.hasSave ? text.newRun : text.play, () => run.newRun()));
  const entries: [Page, string][] = [
    ['howto', text.howTo], ['tree', text.tree], ['stats', text.statistics],
    ['settings', text.settings], ['quit', text.quit],
  ];
  for (const [page, label] of entries) list.append(menuButton(page, 'btn menu', label, () => context.go(page)));
  const first = list.firstElementChild;
  if (first instanceof HTMLElement) {
    first.dataset.autofocus = '';
    first.classList.add('primary');
  }
  menu.append(logo, element('p', 'subtitle', text.subtitle), list, element('p', 'hint', text.hint),
    element('p', 'signature', text.signature));
  return menu;
}

export function howToPlay(context: ScreenContext): HTMLElement {
  const text = STRINGS[context.lang];
  const node = panel(text.howTo, 'wide');
  const grid = element('div', 'how');
  for (const [title, body] of text.howSections) {
    const item = element('section');
    item.append(element('h3', '', title), element('p', '', body));
    grid.append(item);
  }
  node.append(grid, back(context));
  return node;
}

export function statistics(context: ScreenContext): HTMLElement {
  const text = STRINGS[context.lang];
  const s = context.stats();
  const total = s.totalHits + s.totalMisses;
  const node = panel(text.statistics);
  node.append(table([
    [text.runs, String(s.runs)],
    [text.bestScore, String(s.bestScore)],
    [text.bestWave, String(s.bestStage)],
    [text.bestCombo, String(s.bestCombo)],
    [text.peakWpm, String(s.bestWpm)],
    [text.totalWords, String(s.totalWords)],
    [text.accuracy, total ? `%${Math.round((s.totalHits / total) * 100)}` : '—'],
    [text.bosses, String(s.bossesDefeated)],
  ]), back(context));
  return node;
}

export function quitScreen(context: ScreenContext): HTMLElement {
  const text = STRINGS[context.lang];
  const node = panel(text.quitTitle);
  node.append(element('p', '', text.quitText), back(context));
  return node;
}

export function settingsScreen(context: ScreenContext): HTMLElement {
  const text = STRINGS[context.lang];
  const { settings } = context;
  const node = panel(text.settings);
  const form = element('div', 'form');

  const row = (label: string, control: HTMLElement): void => {
    form.append(element('span', 'form-label', label), control);
  };
  const slider = (key: 'master' | 'music' | 'sfx', label: string): void => {
    const input = element('input');
    input.type = 'range';
    input.min = '0';
    input.max = '100';
    input.step = '5';
    input.value = String(Math.round(settings[key] * 100));
    input.dataset.key = key;
    input.setAttribute('aria-label', label);
    input.addEventListener('input', () => {
      settings[key] = Number(input.value) / 100;
      context.changed(false);
    });
    row(label, input);
  };
  function choice<T>(
    key: string, label: string, options: readonly (readonly [T, string])[], current: T, set: (v: T) => void,
  ): void {
    const group = element('div', 'choice');
    options.forEach(([value, name], i) => {
      const option = menuButton(`${key}${i}`, value === current ? 'active' : '', name, () => {
        set(value);
        context.changed(true);
      });
      option.setAttribute('aria-pressed', String(value === current));
      group.append(option);
    });
    row(label, group);
  }
  const toggle = (key: 'screenShake' | 'reducedMotion', label: string): void => {
    choice<boolean>(key, label, [[true, text.on], [false, text.off]], settings[key], (v) => { settings[key] = v; });
  };

  slider('master', text.master);
  slider('music', text.music);
  slider('sfx', text.sfx);

  const isFull = document.fullscreenElement !== null;
  const fullGroup = element('div', 'choice');
  fullGroup.append(menuButton(
    'fullscreen', isFull ? 'active' : '', isFull ? text.on : text.off, () => context.fullscreen()));
  row(text.fullscreen, fullGroup);

  choice<number>('res', text.resolution,
    [[1, text.resolutions.full], [0.75, text.resolutions.medium], [0.5, text.resolutions.low]],
    settings.renderScale, (v) => { settings.renderScale = v; });
  choice<Lang>('lang', text.language, [['tr', 'TR'], ['en', 'EN']], settings.lang, (v) => { settings.lang = v; });
  choice<TextSize>('size', text.textSize,
    [['small', text.sizes.small], ['medium', text.sizes.medium], ['large', text.sizes.large]],
    settings.textSize, (v) => { settings.textSize = v; });
  toggle('screenShake', text.screenShake);
  toggle('reducedMotion', text.reducedMotion);

  node.append(form, back(context));
  return node;
}

export function pauseScreen(context: ScreenContext, resume: () => void, menu: () => void): HTMLElement {
  const text = STRINGS[context.lang];
  const node = panel(text.paused);
  const start = menuButton('resume', 'btn', text.resume, resume);
  start.dataset.autofocus = '';
  const list = element('div', 'stack');
  list.append(
    start,
    menuButton('tree', 'btn secondary', text.tree, () => context.go('tree')),
    menuButton('settings', 'btn secondary', text.settings, () => context.go('settings')),
    menuButton('menu', 'btn secondary', text.menu, menu),
  );
  node.append(element('p', '', text.pausedHint), list);
  return node;
}

export function gameOverScreen(
  view: GameView, text: Strings, newBest: boolean, retry: () => void, menu: () => void,
  title = text.gameOver, message = '',
): HTMLElement {
  const node = panel(title);
  if (message) node.append(element('p', '', message));
  if (newBest) node.append(element('p', 'record', `✦ ${text.newBest} ✦`));
  const start = menuButton('retry', 'btn', text.retry, retry);
  start.dataset.autofocus = '';
  const score = element('div', 'final-score', String(view.score));
  score.setAttribute('aria-label', `${text.finalScore} ${view.score}`);
  node.append(
    score,
    table([
      [text.reachedWave, roman(view.stage)],
      [text.highestCombo, String(view.bestCombo)],
      [text.totalWords, String(view.wordsTyped)],
      [text.accuracy, `%${Math.round(view.accuracy * 100)}`],
      [text.peakWpm, String(view.peakWpm)],
    ]),
    element('p', 'build', view.owned
      .map((o) => o.card.name[view.lang] + (o.stacks > 1 ? ` ×${o.stacks}` : ''))
      .join(' · ')),
    start,
    menuButton('menu', 'btn secondary', text.menu, menu),
  );
  return node;
}
