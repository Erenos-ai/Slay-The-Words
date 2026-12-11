// Yeni Act'e geçiş perdesi. Arkasında canvas eski sahneden yenisine solar; burada yalnızca başlık vardır.
import { roman, type Act } from '../core/run/acts';
import type { Lang } from '../core/Types';
import { element } from './dom';
import { STRINGS } from './strings';

const DURATION_MS = 3400;
const CALM_DURATION_MS = 2000;
/** Hâlâ yazan oyuncu ekranı yanlışlıkla atlamasın. */
const SKIP_DELAY_MS = 600;

export class ActTransition {
  private readonly root = element('div', 'act-transition');
  private startedAt = 0;
  private timer = 0;

  constructor(parent: HTMLElement) {
    this.root.hidden = true;
    this.root.addEventListener('click', () => this.skip());
    parent.append(this.root);
  }

  get active(): boolean {
    return !this.root.hidden;
  }

  show(act: Act, lang: Lang, calm: boolean): void {
    const title = element('div', 'act-card');
    title.append(
      element('span', 'act-number', `ACT ${roman(act.number)}`),
      element('i'),
      element('strong', '', act.name[lang]),
    );
    this.root.replaceChildren(title, element('span', 'act-skip', STRINGS[lang].skipHint));
    const duration = calm ? CALM_DURATION_MS : DURATION_MS;
    this.root.style.setProperty('--duration', `${duration}ms`);
    this.root.style.setProperty('--accent', act.theme.accentLight);
    this.root.hidden = false;
    document.body.classList.add('in-transition');
    this.startedAt = performance.now();
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.finish(), duration);
  }

  skip(): void {
    if (this.active && performance.now() - this.startedAt >= SKIP_DELAY_MS) this.finish();
  }

  finish(): void {
    window.clearTimeout(this.timer);
    if (!this.active) return;
    this.root.hidden = true;
    document.body.classList.remove('in-transition');
    // Perde sırasında odaklanamayan harita düğümü şimdi odaklanır.
    document.querySelector<HTMLElement>('.overlay .node.available')?.focus({ preventScroll: true });
  }
}
