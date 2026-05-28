import { createMemo } from 'solid-js';

interface Props {
  value: number;
  label: string;
}

export function GaugeSvg(props: Props) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const offset = createMemo(() => c * (1 - Math.max(0, Math.min(100, props.value)) / 100));
  const display = createMemo(() => Math.round(Math.max(0, Math.min(100, props.value))));

  return (
    <svg class="gauge" viewBox="0 0 110 110" width="110" height="110">
      <circle class="track" cx="55" cy="55" r={r} fill="none" stroke-width="5" />
      <circle
        class="arc"
        cx="55" cy="55" r={r} fill="none" stroke-width="5"
        stroke-dasharray={c.toFixed(2)}
        stroke-dashoffset={offset().toFixed(2)}
        stroke-linecap="round"
        transform="rotate(-90 55 55)"
      />
      <text class="num" x="55" y="54" text-anchor="middle" dominant-baseline="central">
        {display()}<tspan class="pct-label">%</tspan>
      </text>
      <text class="lbl" x="55" y="76" text-anchor="middle">{props.label}</text>
    </svg>
  );
}
