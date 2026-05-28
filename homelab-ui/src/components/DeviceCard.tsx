import { createMemo, Show } from 'solid-js';
import type { Device } from '../types';
import { MEM_WARN_PCT, MEM_CRIT_PCT, TEMP_WARN_C, TEMP_CRIT_C, TEMP_SCALE_C, SECONDS_PER_DAY, UPTIME_BAR_DAYS } from '../constants';
import { fmtUptime, fmtBytes, barClass, DEVICE_TYPE_LABEL, DEVICE_STATUS_LABEL } from '../utils/format';
import { GaugeSvg } from './GaugeSvg';
import { UptimeStrip } from './UptimeStrip';

interface Props { device: Device; }

export function DeviceCard(props: Props) {
  const statusCls  = createMemo(() => props.device.status === 'operational' ? '' : props.device.status);
  const memPct     = createMemo(() =>
    props.device.mem.total > 0 ? (props.device.mem.used / props.device.mem.total) * 100 : 0
  );
  const tempBarPct = createMemo(() =>
    Math.min(100, ((props.device.temp ?? 0) / TEMP_SCALE_C) * 100)
  );
  const uptimeBarPct = createMemo(() =>
    Math.min(100, (props.device.uptimeS / (SECONDS_PER_DAY * UPTIME_BAR_DAYS)) * 100)
  );
  const loadBarPct = createMemo(() =>
    props.device.load ? Math.min(100, (props.device.load[0] / 4) * 100) : 30
  );

  return (
    <div class={`device ${statusCls()}`} data-id={props.device.id}>
      <div class="d-head">
        <div class="d-id">
          <div class="d-name">{props.device.name}</div>
          <div class="d-sub">
            <span class="type-badge">{DEVICE_TYPE_LABEL[props.device.type]}</span>
            <span>{props.device.model}</span>
          </div>
        </div>
        <span class={`status-pill ${statusCls()}`}>
          <span class="dot" />
          {DEVICE_STATUS_LABEL[props.device.status]}
        </span>
      </div>

      <UptimeStrip uptime90={props.device.uptime90} />

      <div class="metrics">
        <GaugeSvg value={props.device.cpu} label="CPU" />
        <div class="stats">
          <div class="stat">
            <span class="k">MEM</span>
            <span class="bar">
              <i class={barClass(memPct(), MEM_WARN_PCT, MEM_CRIT_PCT)} style={{ width: `${memPct()}%` }} />
            </span>
            <span class="v">
              {fmtBytes(props.device.mem.used)}<span class="dim"> / {fmtBytes(props.device.mem.total)}</span>
            </span>
          </div>
          <div class="stat">
            <span class="k">TEMP</span>
            <span class="bar">
              <i class={barClass(props.device.temp ?? 0, TEMP_WARN_C, TEMP_CRIT_C)} style={{ width: `${tempBarPct()}%` }} />
            </span>
            <span class="v">
              <Show when={props.device.temp != null} fallback="—">
                {props.device.temp} °C
              </Show>
            </span>
          </div>
          <div class="stat">
            <span class="k">UPTIME</span>
            <span class="bar">
              <i style={{ width: `${uptimeBarPct()}%` }} />
            </span>
            <span class="v">{fmtUptime(props.device.uptimeS)}</span>
          </div>
          <div class="stat">
            <span class="k">{props.device.load ? 'LOAD' : 'NET'}</span>
            <span class="bar">
              <i style={{ width: `${loadBarPct()}%` }} />
            </span>
            <span class="v">{props.device.load ? props.device.load.join('  ') : '— —'}</span>
          </div>
        </div>
      </div>

      <div class="d-foot">
        <span>{props.device.ip}</span>
        <span class="arch">{props.device.arch}</span>
      </div>
    </div>
  );
}
