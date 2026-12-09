import { Injectable } from '@angular/core';
import { Insight } from '../../../core/api/api.types';
import { InsightPresentation, InsightView } from '../models/insight-view.model';

const RANK: Record<string, 0 | 1 | 2> = { critical: 0, warning: 1, info: 2 };

/** Pure phrasing of server-computed insights. The UI never computes insights itself. */
@Injectable({ providedIn: 'root' })
export class InsightsEngineService {
  present(i: Insight): InsightPresentation {
    const d = i.details ?? {};
    const v = (key: string): string => {
      const x = (d as Record<string, unknown>)[key];
      return x === undefined || x === null ? '?' : String(x);
    };
    const severityRank = RANK[i.severity ?? ''] ?? 2;

    switch (i.type) {
      case 'idle':
        return {
          title: 'Idle runner',
          why: `No jobs for ${v('value')} h — it may be costing money while doing nothing.`,
          action: 'Pause the runner or remove it from its team.',
          severityRank,
        };
      case 'zombie':
        return {
          title: 'Unreachable runner',
          why: `Offline for ${v('value')} h but still registered.`,
          action: 'Check the runner host, or unregister it.',
          severityRank,
        };
      case 'underutilized':
        return {
          title: 'Underutilized runner',
          why: `Only ${v('value')} jobs in the window.`,
          action: 'Move workloads onto fewer runners.',
          severityRank,
        };
      case 'high_failure_rate':
        return {
          title: 'High failure rate',
          why: `${v('value')}% of finished jobs failed (${v('failed')}/${v('finished')}).`,
          action: 'Review the recent failed jobs on this runner.',
          severityRank,
        };
      case 'cost_spike':
        return {
          title: 'Cost spike',
          why: `Cost rose ${v('value')}% (${v('previous')} → ${v('current')} ${v('currency')}).`,
          action: 'Review the most expensive jobs on this runner.',
          severityRank,
        };
      case 'sync_failure':
        return {
          title: 'Sync failing',
          why: 'Jobs are no longer synchronized from GitLab.',
          action: "Check the sync user's GitLab credentials.",
          severityRank,
        };
      default:
        return {
          title: 'Insight',
          why: i.description ?? '',
          action: '',
          severityRank,
        };
    }
  }

  sort(list: InsightView[]): InsightView[] {
    const t = (x: InsightView) => Date.parse(x.insight.detected_at ?? '') || 0;
    return [...list].sort((a, b) => a.view.severityRank - b.view.severityRank || t(b) - t(a));
  }
}
