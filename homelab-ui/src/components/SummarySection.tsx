import { createMemo, For, Show } from 'solid-js';
import type { Device } from '../types';
import { computeSummaryStats } from '../utils/stats';

interface Props { devices: Device[]; }

export function SummarySection(props: Props) {
  const stats = createMemo(() => computeSummaryStats(props.devices));

  return (
    <section class="summary">
      <div class="tile">
        <div class="tile-label">Devices Monitored</div>
        <div class="tile-value">
          {stats().operational}<span class="unit">/ {stats().total}</span>
        </div>
        <div class="tile-foot">
          <span class="mini-bar">
            <For each={props.devices}>
              {(d) => <i class={d.status === 'operational' ? 'on' : d.status === 'degraded' ? 'warn' : 'off'} />}
            </For>
          </span>
        </div>
      </div>

      <div class="tile">
        <div class="tile-label">Avg. CPU Load</div>
        <div class="tile-value">
          {stats().avgCpuPct.toFixed(1)}<span class="unit">%</span>
        </div>
        <div class="tile-foot">
          <span class="delta">across {stats().activeCpuHosts} hosts</span>
        </div>
      </div>

      <div class="tile">
        <div class="tile-label">Memory In Use</div>
        <div class="tile-value">
          {stats().memUsedGb.toFixed(1)}<span class="unit">/ {stats().memTotalGb.toFixed(1)} GB</span>
        </div>
        <div class="tile-foot">
          <span class="delta">{stats().memUsedPct.toFixed(0)}% of pool</span>
        </div>
      </div>

      <div class="tile">
        <div class="tile-label">Avg. Temperature</div>
        <div class="tile-value">
          {stats().avgTempC.toFixed(0)}<span class="unit">°C</span>
        </div>
        <div class="tile-foot">
          <span class="delta">{stats().tempSensorCount} sensors reporting</span>
        </div>
      </div>

      <div class="tile">
        <div class="tile-label">Uptime · 24h</div>
        <div class="tile-value">
          {(stats().uptime24hFraction * 100).toFixed(2)}<span class="unit">%</span>
        </div>
        <div class="tile-foot">
          <Show
            when={stats().incidents > 0}
            fallback={<span class="delta up">● no incidents</span>}
          >
            <span class="delta down">
              ● {stats().incidents} {stats().incidents === 1 ? 'incident' : 'incidents'}
            </span>
          </Show>
        </div>
      </div>
    </section>
  );
}
