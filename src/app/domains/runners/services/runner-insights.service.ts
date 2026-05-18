import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { delay } from 'rxjs/operators';
import { InsightsEngineService } from '../../../shared/services/insights-engine.service';
import { Insight } from '../../insights/models/insight.model';

@Injectable({ providedIn: 'root' })
export class RunnerInsightsService {
  private readonly insightsEngine = inject(InsightsEngineService);

  getRunnerInsights(runnerId: string): Observable<Insight[]> {
    const insights = this.insightsEngine.generateInsights({});
    return of(insights).pipe(delay(300));
  }
}
