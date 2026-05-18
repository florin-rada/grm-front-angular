export interface Runner {
  id: string;
  name: string;
  status: 'active' | 'idle' | 'offline' | 'paused';
  tags: string[];
  team: string;
  lastJobAt: string; // ISO string
  costMtd: number;
  ipAddress: string;
  version: string;
}

export interface RunnerFilter {
  status?: string;
  team?: string;
  tag?: string;
  search?: string;
}
