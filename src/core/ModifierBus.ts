import type { CardApi, CardHooks, HookContexts, HookName } from './Types';

/** Kart hook'larını toplayan ve tetikleyen yayın hattı. Oyun kurallarını bilmez. */
export class ModifierBus {
  private subscribers: CardHooks[] = [];

  subscribe(hooks: CardHooks): void {
    this.subscribers.push(hooks);
  }

  clear(): void {
    this.subscribers = [];
  }

  emit<K extends HookName>(name: K, ctx: HookContexts[K], api: CardApi): void {
    for (const hooks of this.subscribers) {
      const handler = hooks[name] as ((c: HookContexts[K], a: CardApi) => void) | undefined;
      handler?.(ctx, api);
    }
  }
}
