import { createSignal, onMount, onCleanup } from 'solid-js';
import type { HomelabData, HomelabSource } from '../types';

export function createHomelabData(source: HomelabSource) {
  const [data, setData] = createSignal<HomelabData | null>(null);
  const [stale, setStale] = createSignal(false);

  async function tick() {
    try {
      const result = await source.fetch();
      setData(result);
      setStale(false);
    } catch {
      setStale(true);
    }
  }

  onMount(() => {
    tick();
    const id = setInterval(tick, source.refreshMs);
    onCleanup(() => clearInterval(id));
  });

  return { data, stale };
}
