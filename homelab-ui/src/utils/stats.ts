import type { Device } from '../types';

export interface SummaryStats {
  total:            number;
  operational:      number;
  incidents:        number;
  avgCpuPct:        number;
  activeCpuHosts:   number;
  memUsedGb:        number;
  memTotalGb:       number;
  memUsedPct:       number;
  avgTempC:         number;
  tempSensorCount:  number;
  uptime24hFraction: number;
}

export function computeSummaryStats(devices: Device[]): SummaryStats {
  const total       = devices.length;
  const operational = devices.filter(d => d.status === 'operational').length;
  const incidents   = devices.filter(d => d.status !== 'operational').length;

  const activeHosts   = devices.filter(d => d.status !== 'down');
  const avgCpuPct     = activeHosts.reduce((acc, d) => acc + d.cpu, 0) / Math.max(1, activeHosts.length);

  const memUsedGb  = devices.reduce((acc, d) => acc + d.mem.used,  0);
  const memTotalGb = devices.reduce((acc, d) => acc + d.mem.total, 0);
  const memUsedPct = memTotalGb > 0 ? (memUsedGb / memTotalGb) * 100 : 0;

  const tempDevices = devices.filter(d => d.temp != null);
  const avgTempC    = tempDevices.reduce((acc, d) => acc + (d.temp ?? 0), 0) / Math.max(1, tempDevices.length);

  const uptime24hFraction = total > 0
    ? devices.reduce((acc, d) => acc + (d.uptime90[d.uptime90.length - 1] ?? 1), 0) / total
    : 1;

  return {
    total, operational, incidents,
    avgCpuPct, activeCpuHosts: activeHosts.length,
    memUsedGb, memTotalGb, memUsedPct,
    avgTempC, tempSensorCount: tempDevices.length,
    uptime24hFraction,
  };
}
