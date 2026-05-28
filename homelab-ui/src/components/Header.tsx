import { createSignal, onMount, onCleanup, createMemo, Show } from 'solid-js';
import type { Device } from '../types';

const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const pad = (n: number) => String(n).padStart(2, '0');

function pluralDevice(count: number) {
  return `${count} Device${count !== 1 ? 's' : ''}`;
}

interface Props {
  devices: Device[];
  stale:   boolean;
}

export function Header(props: Props) {
  const [now, setNow] = createSignal(new Date());

  onMount(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    onCleanup(() => clearInterval(id));
  });

  const downCount = createMemo(() => props.devices.filter(d => d.status === 'down').length);
  const degCount  = createMemo(() => props.devices.filter(d => d.status === 'degraded').length);

  const isHealthy     = createMemo(() => downCount() === 0 && degCount() === 0);
  const overallCls    = createMemo(() => isHealthy() ? 'header-status' : 'header-status degraded');
  const overallLabel  = createMemo(() => {
    if (downCount() > 0) return `${pluralDevice(downCount())} Offline · ${degCount()} Degraded`;
    if (degCount()  > 0) return `${pluralDevice(degCount())} Degraded`;
    return 'All Systems Operational';
  });

  const timeStr = createMemo(() => {
    const d = now();
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  });
  const dateStr = createMemo(() => {
    const d = now();
    return `${MONTHS[d.getMonth()]} ${pad(d.getDate())} ${d.getFullYear()}`;
  });

  return (
    <header class="bar">
      <div class="brand">
        <div class="brand-mark" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M8 1 L15 14 H1 Z" fill="#fff" />
          </svg>
        </div>
        <div class="brand-name">
          homelab<span class="sep">/</span><span class="sub">overview</span>
        </div>
      </div>

      <div class={overallCls()}>
        <span class="dot" />
        <span class="label">{overallLabel()}</span>
      </div>

      <div class="clock">
        <span class="date">{dateStr()}</span>
        <span class="time">{timeStr()}</span>
        <span class="live">
          <span class="dot" />
          <Show when={!props.stale} fallback="STALE">LIVE</Show>
        </span>
      </div>
    </header>
  );
}
