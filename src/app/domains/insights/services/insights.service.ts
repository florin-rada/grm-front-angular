import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiClientService, QueryParams } from '../../../core/services/api-client.service';
import { Insight, Page, PageRequest } from '../../../core/api/api.types';
import { InsightQuery, InsightView } from '../models/insight-view.model';
import { InsightsEngineService } from './insights-engine.service';

@Injectable({ providedIn: 'root' })
export class InsightsService {
  private readonly api = inject(ApiClientService);
  private readonly engine = inject(InsightsEngineService);

  list(q: InsightQuery, p: PageRequest): Observable<Page<InsightView>> {
    return this.fetch('/insights', q, p);
  }

  listForRunner(
    runnerId: number,
    q: Omit<InsightQuery, 'runner_ids'>,
    p: PageRequest,
  ): Observable<Page<InsightView>> {
    return this.fetch(`/runners/${runnerId}/insights`, q, p);
  }

  /** A 409 (already resolved) surfaces as the interceptor's ApiError for the caller. */
  resolve(id: number): Observable<InsightView> {
    return this.api.put<Insight>(`/insights/${id}/resolve`).pipe(map((i) => this.toView(i)));
  }

  private fetch(
    path: string,
    q: Omit<InsightQuery, 'runner_ids'> & Partial<Pick<InsightQuery, 'runner_ids'>>,
    p: PageRequest,
  ): Observable<Page<InsightView>> {
    const params: QueryParams = {
      status: q.status,
      type: q.types,
      severity: q.severities,
      runner_id: q.runner_ids,
      page: p.page,
      per_page: p.per_page,
    };
    return this.api.getPage<Insight>(path, params).pipe(
      map((page) => ({ ...page, items: this.engine.sort(page.items.map((i) => this.toView(i))) })),
    );
  }

  private toView(insight: Insight): InsightView {
    return { insight, view: this.engine.present(insight) };
  }
}
