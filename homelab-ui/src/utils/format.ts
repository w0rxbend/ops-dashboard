import type { DeviceStatus, DeviceType } from '../types';
import { SECONDS_PER_DAY } from '../constants';

export function fmtUptime(seconds: number): string {
  if (!seconds) return '—';
  const days    = Math.floor(seconds / SECONDS_PER_DAY);
  const hours   = Math.floor((seconds % SECONDS_PER_DAY) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days  > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function fmtBytes(gb: number): string {
  if (gb >= 1) return `${gb.toFixed(1)} GB`;
  const mb = gb * 1024;
  if (mb >= 1) return `${mb.toFixed(0)} MB`;
  return `${(mb * 1024).toFixed(0)} KB`;
}

export function barClass(value: number, warnAt: number, critAt: number): string {
  if (value >= critAt) return 'crit';
  if (value >= warnAt) return 'warn';
  return '';
}

export const DEVICE_TYPE_LABEL: Record<DeviceType, string> = {
  sbc:    'SBC',
  router: 'Router',
  switch: 'Switch',
  camera: 'Camera',
  sensor: 'Sensor',
};

export const DEVICE_STATUS_LABEL: Record<DeviceStatus, string> = {
  operational: 'Operational',
  degraded:    'Degraded',
  down:        'Offline',
};
