import { Injectable, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import { QueryParams } from '../../core/services/api-client.service';
import { MAX_WINDOW_DAYS, ReportFilter, TimePreset } from '../models/report-filter.model';

const DAY_MS = 86_400_000;
const PRESET_DAYS: Record<TimePreset, number> = { '24h': 1, '7d': 7, '30d': 30, '90d': 90 };

function defaultFilter(now: Date, days = 30): ReportFilter {
  return {
    from: new Date(now.getTime() - days * DAY_MS),
    to: new Date(now.getTime()),
    preset: '30d',
    bucket: 'day',
    team_ids: [],
    runner_ids: [],
    project_ids: [],
    tags: [],
    statuses: [],
    branches: [],
    names: [],
  };
}

@Injectable({ providedIn: 'root' })
export class FiltersService {
  private readonly state = signal<ReportFilter>(defaultFilter(new Date()));

  readonly filter = this.state.asReadonly();
  readonly filter$: Observable<ReportFilter> = toObservable(this.state);

  update(patch: Partial<ReportFilter>): void {
    this.state.update((f) => {
      // An explicit absolute range makes the window fixed; a preset patch wins otherwise.
      const fixed = 'from' in patch || 'to' in patch;
      const preset = 'preset' in patch ? patch.preset : fixed ? null : f.preset;
      return { ...f, ...patch, preset };
    });
  }

  /** Resolves a rolling preset against `now`; absolute ranges are returned unchanged. */
  resolve(f: ReportFilter, now: Date = new Date()): ReportFilter {
    if (!f.preset) return f;
    return {
      ...f,
      from: new Date(now.getTime() - PRESET_DAYS[f.preset] * DAY_MS),
      to: new Date(now.getTime()),
    };
  }

  applyPreset(p: TimePreset, now: Date = new Date()): void {
    this.update({
      from: new Date(now.getTime() - PRESET_DAYS[p] * DAY_MS),
      to: new Date(now.getTime()),
      preset: p,
    });
  }

  reset(now: Date = new Date()): void {
    this.state.set(defaultFilter(now));
  }

  validate(f: ReportFilter): string | null {
    const span = f.to.getTime() - f.from.getTime();
    if (!(span > 0)) return 'Start must be before end.';
    if (span > MAX_WINDOW_DAYS * DAY_MS) {
      return `The time window can be at most ${MAX_WINDOW_DAYS} days.`;
    }
    return null;
  }

  toQueryParams(f: ReportFilter, omit: (keyof ReportFilter)[] = []): QueryParams {
    const all: Record<Exclude<keyof ReportFilter, 'preset'>, [string, QueryParams[string]]> = {
      from: ['from', f.from],
      to: ['to', f.to],
      bucket: ['bucket', f.bucket],
      team_ids: ['team_id', f.team_ids],
      runner_ids: ['runner_id', f.runner_ids],
      project_ids: ['project_id', f.project_ids],
      tags: ['tag', f.tags],
      statuses: ['status', f.statuses],
      branches: ['branch', f.branches],
      names: ['name', f.names],
    };
    const out: QueryParams = {};
    for (const key of Object.keys(all) as (keyof typeof all)[]) {
      if (omit.includes(key)) continue;
      const [name, value] = all[key];
      out[name] = value;
    }
    return out;
  }
}
