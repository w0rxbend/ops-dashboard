export type DeviceType = 'sbc' | 'router' | 'switch' | 'camera' | 'sensor';
export type DeviceStatus = 'operational' | 'degraded' | 'down';

export interface DeviceMem {
  used: number;
  total: number;
}

export interface Device {
  id: string;
  name: string;
  type: DeviceType;
  model: string;
  ip: string;
  arch: string;
  status: DeviceStatus;
  cpu: number;
  cpuHist: number[];
  mem: DeviceMem;
  temp: number | null;
  uptimeS: number;
  load: [number, number, number] | null;
  uptime90: number[];
}

export interface HomelabData {
  ts: number;
  devices: Device[];
}

export interface HomelabSource {
  refreshMs: number;
  fetch(): Promise<HomelabData>;
}
