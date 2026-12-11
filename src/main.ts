import { SoundEngine } from './audio/SoundEngine';
import { GameEngine } from './core/GameEngine';
import { Run } from './core/run/Run';
import { loadSettings, loadStats, recordRun, saveSettings } from './core/Storage';
import { toLetter } from './core/turkish';
import type { TextSize } from './core/Types';
import { Renderer } from './render/Renderer';
import { UIManager } from './ui/UIManager';
import './style.css';

const MAX_DT = 0.05;
const TEXT_SCALE: Record<TextSize, number> = { small: 0.9, medium: 1, large: 1.16 };

function must<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`#${id} bulunamadı`);
  return node as T;
}

const settings = loadSettings();
const engine = new GameEngine();
const run = new Run(engine);
const sound = new SoundEngine(settings);
const renderer = new Renderer(must<HTMLCanvasElement>('game'), settings);
let renderScale = settings.renderScale;

function syncEngine(): void {
  engine.lang = settings.lang;
  engine.textScale = TEXT_SCALE[settings.textSize];
  document.documentElement.style.setProperty('--text', String(engine.textScale));
}
syncEngine();

const newRun = (): void => {
  sound.unlock();
  // Üzerine yazılan yarım run istatistiklere geçer.
  const abandoned = run.abandonedSummary();
  if (abandoned) recordRun(abandoned);
  run.start();
};
const ui = new UIManager(must('ui'), settings, {
  newRun,
  continueRun: () => { sound.unlock(); if (!run.resume()) newRun(); },
  resume: () => engine.togglePause(),
  pause: () => engine.pause(),
  // Run kayıtlı kalır; ana menüden sürdürülebilir.
  menu: () => engine.toMenu(),
  applySettings: () => {
    sound.unlock();
    saveSettings(settings);
    syncEngine();
    sound.applyVolumes();
    if (renderScale !== settings.renderScale) {
      renderScale = settings.renderScale;
      renderer.refresh();
    }
  },
  stats: loadStats,
  // Tarayıcı yalnızca betiğin açtığı pencerelerin kapanmasına izin verir.
  quit: () => window.close(),
  uiSound: (kind) => { sound.unlock(); sound.ui(kind); },
}, run);

// Canvas yazı tipleri ilk kareden önce istenir (Türkçe alt kümesi dahil).
for (const weight of [600, 800]) void document.fonts.load(`${weight} 23px "JetBrains Mono"`, 'aığşİ');

window.addEventListener('pointerdown', () => sound.unlock());

window.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const { key, target } = event;
  const vertical = key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0;
  const horizontal = key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0;
  const phase = engine.phase;
  sound.unlock();

  if (ui.transitioning) {
    event.preventDefault();
    if (!event.repeat && ['Enter', ' ', 'Escape'].includes(key)) ui.skipTransition();
    return;
  }

  if (phase === 'playing') {
    if (event.repeat) return;
    if (key === 'Escape') {
      if (engine.targetId === null) engine.togglePause();
      else engine.breakLock();
      return;
    }
    const letter = toLetter(key, engine.lang);
    if (letter) {
      event.preventDefault();
      engine.typeLetter(letter);
    }
    return;
  }

  const onMap = phase === 'map' || phase === 'encounter';
  const typingInput = target instanceof HTMLInputElement;
  if (onMap) {
    const index = ['1', '2', '3'].indexOf(key);
    if (index >= 0 && !event.repeat) ui.pickCard(index);
  }
  const step = vertical || ((onMap || ui.inTree) && !typingInput ? horizontal : 0);
  if (step) {
    event.preventDefault();
    if (onMap && ui.hasCards) ui.moveCard(step);
    else ui.moveFocus(step);
  } else if (key === 'Escape' && !event.repeat) {
    if (ui.back()) return;
    if (phase === 'paused' || onMap) engine.togglePause();
  } else if (key === 'Enter' && phase === 'paused' && !(target instanceof HTMLButtonElement)) {
    // Odaklı butonlar kendi tıklamasını üretir; bu yol yalnızca odak yokken çalışır.
    event.preventDefault();
    engine.togglePause();
  }
});

const autoPause = (): void => { if (engine.phase === 'playing') engine.togglePause(); };
window.addEventListener('blur', autoPause);
document.addEventListener('visibilitychange', () => { if (document.hidden) autoPause(); });

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min(Math.max(0, (now - last) / 1000), MAX_DT);
  last = now;
  engine.setWorldWidth(renderer.worldWidth);
  engine.update(dt);
  for (const event of engine.drainEvents()) {
    sound.handle(event);
    renderer.handle(event);
    ui.handle(event);
    if (event.type === 'combatWon') {
      run.combatWon();
      if (engine.phase === 'victory') ui.setResult(recordRun(engine.summary()).newBest);
    } else if (event.type === 'gameOver') {
      run.fail();
      ui.setResult(recordRun(engine.summary()).newBest);
    }
  }
  sound.update(engine.combo, engine.phase === 'playing', engine.boss !== null);
  renderer.draw(engine, dt);
  const { scale, top } = renderer.layout;
  ui.setLayout(scale, top);
  ui.sync(engine);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Yalnızca geliştirmede: konsoldan durum inceleme ve test.
if (import.meta.env.DEV) Object.assign(window, { __engine: engine, __run: run });
