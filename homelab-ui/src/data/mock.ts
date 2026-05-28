import type { Device, DeviceStatus, HomelabData, HomelabSource } from '../types';
import { SECONDS_PER_DAY } from '../constants';

// ─── PRNG + hashing ──────────────────────────────────────────────────────────

/** Mulberry32 — fast, seedable 32-bit PRNG. */
function mulberry32(seed: number): () => number {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a 32-bit hash — stable, deterministic string → number. */
function fnv1aHash(s: string): number {
  let hash = 2166136261;
  for (let i = 0; i < s.length; i++) {
    hash ^= s.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// ─── Seed types ───────────────────────────────────────────────────────────────

interface UptimeIncident {
  /** 0-based index into the 90-day window */
  day: number;
  /** Fraction of that day that was up (0 = fully down, 1 = fully up) */
  fraction: number;
}

interface DeviceSeed {
  id:          string;
  name?:       string; // defaults to id when omitted
  type:        Device['type'];
  model:       string;
  ip:          string;
  arch:        string;
  cores:       number;
  memGB:       number;
  baseCpu:     number;
  baseTemp:    number;
  uptimeDays:  number;
  degraded?:   boolean;
  incidents?:  UptimeIncident[];
}

// ─── Device registry ──────────────────────────────────────────────────────────

const DEVICES: DeviceSeed[] = [
  { id: 'pi-master',      type: 'sbc',    model: 'Raspberry Pi 5',       ip: '10.0.10.10', arch: 'linux/arm64', cores: 4, memGB: 8,      baseCpu: 22, baseTemp: 48, uptimeDays: 47 },
  { id: 'pi-worker-1',    type: 'sbc',    model: 'Raspberry Pi 4',       ip: '10.0.10.11', arch: 'linux/arm64', cores: 4, memGB: 4,      baseCpu: 18, baseTemp: 52, uptimeDays: 12 },
  { id: 'pi-worker-2',    type: 'sbc',    model: 'Raspberry Pi 4',       ip: '10.0.10.12', arch: 'linux/arm64', cores: 4, memGB: 4,      baseCpu: 31, baseTemp: 55, uptimeDays: 31 },
  { id: 'rockpi-nas',     type: 'sbc',    model: 'Rock Pi 5B',           ip: '10.0.10.20', arch: 'linux/arm64', cores: 8, memGB: 16,     baseCpu: 12, baseTemp: 44, uptimeDays: 89 },
  { id: 'orangepi-media', type: 'sbc',    model: 'Orange Pi 5 Plus',     ip: '10.0.10.21', arch: 'linux/arm64', cores: 8, memGB: 16,     baseCpu: 41, baseTemp: 62, uptimeDays: 5 },
  { id: 'udm-pro',        type: 'router', model: 'UniFi Dream Machine',  ip: '10.0.0.1',   arch: 'linux/arm64', cores: 4, memGB: 4,      baseCpu: 14, baseTemp: 51, uptimeDays: 124 },
  { id: 'usw-24-poe',     type: 'switch', model: 'UniFi Switch 24 PoE', ip: '10.0.0.2',   arch: 'linux/mips',  cores: 1, memGB: 0.25,   baseCpu: 8,  baseTemp: 46, uptimeDays: 218 },
  { id: 'cam-front-door', type: 'camera', model: 'ESP32-CAM',            ip: '10.0.20.50', arch: 'esp32',       cores: 2, memGB: 0.004,  baseCpu: 36, baseTemp: 58, uptimeDays: 9 },
  {
    id: 'cam-garage', type: 'camera', model: 'ESP32-CAM', ip: '10.0.20.51', arch: 'esp32',
    cores: 2, memGB: 0.004, baseCpu: 78, baseTemp: 71, uptimeDays: 0.4, degraded: true,
    incidents: [
      { day: 12, fraction: 0.45 },
      { day: 13, fraction: 0.55 },
      { day: 47, fraction: 0.40 },
    ],
  },
  {
    id: 'sensor-attic', type: 'sensor', model: 'ESP32 + BME280', ip: '10.0.20.60', arch: 'esp32',
    cores: 1, memGB: 0.0005, baseCpu: 4, baseTemp: 39, uptimeDays: 18,
    incidents: [{ day: 31, fraction: 0 }],
  },
];

// ─── Per-device caches (initialised once at module load) ──────────────────────

const uptime90Cache = new Map<string, number[]>(
  DEVICES.map(seed => [seed.id, buildUptime90(seed)])
);

const cpuHistCache = new Map<string, number[]>(
  DEVICES.map(seed => {
    const rand = mulberry32(fnv1aHash(seed.id) ^ 0xbeef);
    const history = Array.from({ length: 60 }, () =>
      clamp(seed.baseCpu + (rand() - 0.5) * 25, 2, 100)
    );
    return [seed.id, history];
  })
);

const bootTimeCache = new Map<string, number>(
  DEVICES.map(seed => [seed.id, Date.now() - seed.uptimeDays * SECONDS_PER_DAY * 1000])
);

// ─── Pure helpers ─────────────────────────────────────────────────────────────

function buildUptime90(seed: DeviceSeed): number[] {
  const rand = mulberry32(fnv1aHash(seed.id));
  return Array.from({ length: 90 }, (_, day) => {
    const incident = seed.incidents?.find(inc => inc.day === day);
    if (incident !== undefined) return incident.fraction;
    const roll = rand();
    if (roll > 0.97)  return 0.6 + rand() * 0.3;
    if (roll > 0.995) return 0;
    return 1;
  });
}

function computeLoad(cpu: number, cores: number, arch: string): [number, number, number] | null {
  if (arch === 'esp32' || arch.includes('mips')) return null;
  return [
    +(cpu / 100 * cores * 1.1).toFixed(2),
    +(cpu / 100 * cores * 0.9).toFixed(2),
    +(cpu / 100 * cores * 0.8).toFixed(2),
  ];
}

function computeStatus(seed: DeviceSeed, cpu: number, temp: number, now: number): DeviceStatus {
  // Simulated periodic outage for the attic sensor
  if (seed.id === 'sensor-attic' && Math.floor(now / 30000) % 7 === 0) return 'down';
  if (seed.degraded || cpu > 90 || temp > 75) return 'degraded';
  return 'operational';
}

// ─── Stateful helpers (explicit mutation) ─────────────────────────────────────

function advanceCpuHistory(deviceId: string, sample: number): number[] {
  const history = cpuHistCache.get(deviceId)!;
  history.push(sample);
  history.shift();
  return history.slice();
}

// ─── Live sample assembly ─────────────────────────────────────────────────────

function liveSample(seed: DeviceSeed, now: number): Device {
  const rand       = mulberry32(fnv1aHash(seed.id) ^ Math.floor(now / 4000));
  const cpu        = clamp(seed.baseCpu + (rand() - 0.5) * 18, 2, 100);
  const memUsedGb  = clamp(seed.memGB * (0.4 + (rand() - 0.5) * 0.25 + (seed.degraded ? 0.25 : 0)), 0.05, seed.memGB * 0.95);
  const tempC      = seed.baseTemp + (rand() - 0.5) * 6 + (seed.degraded ? 8 : 0);
  const status     = computeStatus(seed, cpu, tempC, now);
  const isDown     = status === 'down';
  const uptimeS    = isDown ? 0 : Math.floor((now - (bootTimeCache.get(seed.id) ?? now)) / 1000);

  return {
    id:      seed.id,
    name:    seed.name ?? seed.id,
    type:    seed.type,
    model:   seed.model,
    ip:      seed.ip,
    arch:    seed.arch,
    status,
    cpu:     isDown ? 0 : +cpu.toFixed(1),
    cpuHist: isDown ? Array(60).fill(0) : advanceCpuHistory(seed.id, cpu),
    mem:     { used: isDown ? 0 : +memUsedGb.toFixed(2), total: seed.memGB },
    temp:    isDown ? null : +tempC.toFixed(0),
    uptimeS,
    load:    isDown ? null : computeLoad(cpu, seed.cores, seed.arch),
    uptime90: uptime90Cache.get(seed.id)!,
  };
}

// ─── Exported source ──────────────────────────────────────────────────────────

export const mockSource: HomelabSource = {
  refreshMs: 4000,
  async fetch(): Promise<HomelabData> {
    await new Promise(resolve => setTimeout(resolve, 80));
    const now = Date.now();
    return { ts: now, devices: DEVICES.map(seed => liveSample(seed, now)) };
  },
};
