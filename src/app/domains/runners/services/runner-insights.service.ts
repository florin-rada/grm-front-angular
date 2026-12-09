import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { InsightView, InsightsService } from '../../insights';

/** Open insights of one runner; delegates to the insights domain. */
@Injectable({ providedIn: 'root' })
export class RunnerInsightsService {
  private readonly insights = inject(InsightsService);

  open(runnerId: number): Observable<InsightView[]> {
    return this.insights
      .listForRunner(runnerId, { status: 'open', types: [], severities: [] }, { page: 1, per_page: 50 })
      .pipe(map((p) => p.items));
  }

  resolve(insightId: number): Observable<InsightView> {
    return this.insights.resolve(insightId);
  }
}
