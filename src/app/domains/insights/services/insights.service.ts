import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { delay } from 'rxjs/operators';
import { Insight, InsightFilter } from '../models/insight.model';
import { InsightsEngineService } from '../../../shared/services/insights-engine.service';

@Injectable({ providedIn: 'root' })
export class InsightsService {
  private readonly engine = inject(InsightsEngineService);

  getInsights(filter?: InsightFilter): Observable<Insight[]> {
    const all = this.engine.generateInsights({});
    const filtered = this.applyFilter(all, filter);
    return of(filtered).pipe(delay(400));
  }

  dismissInsight(_id: string): Observable<void> {
    return of(void 0).pipe(delay(200));
  }

  private applyFilter(insights: Insight[], filter?: InsightFilter): Insight[] {
    if (!filter) return insights;
    return insights.filter((i) => {
      if (filter.type && i.type !== filter.type) return false;
      if (filter.severity && i.severity !== filter.severity) return false;
      if (filter.team && i.team !== filter.team) return false;
      return true;
    });
  }
}
