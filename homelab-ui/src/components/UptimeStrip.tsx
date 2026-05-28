import { createMemo, For } from 'solid-js';

interface Props {
  uptime90: number[];
}

export function UptimeStrip(props: Props) {
  const upPct = createMemo(() =>
    props.uptime90.reduce((s, v) => s + v, 0) / Math.max(1, props.uptime90.length) * 100
  );

  return (
    <div class="uptime">
      <div class="uptime-strip">
        <For each={props.uptime90}>
          {(v) => {
            const cls = v >= 0.99 ? '' : v >= 0.5 ? 'warn' : 'down';
            return <i class={cls} />;
          }}
        </For>
      </div>
      <div class="uptime-meta">
        <span>Last 90 days</span>
        <span class="pct">{upPct().toFixed(2)}%</span>
      </div>
    </div>
  );
}
