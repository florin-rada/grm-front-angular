export type RunnerDisplayStatus = 'paused' | 'online' | 'offline' | 'stale' | 'never_contacted' | 'unknown';

export type RunnerStatusFilter = 'online' | 'offline' | 'stale' | 'never_contacted';

export interface RunnerListFilter {
  team_id?: number;
  tag?: string;
  status?: RunnerStatusFilter;
  online?: boolean;
}

/** Editable fields of a runner as the edit form holds them (tags already parsed). */
export interface RunnerEditForm {
  description: string;
  tags: string[];
  run_untagged: boolean;
  locked: boolean;
  /** Seconds; null when empty. */
  maximum_timeout: number | null;
  sync_active: boolean;
}
