import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { InsightView } from '../../insights';

/** Placeholder until the runners domain is wired to InsightsService.listForRunner. */
@Injectable({ providedIn: 'root' })
export class RunnerInsightsService {
  getRunnerInsights(_runnerId: string): Observable<InsightView[]> {
    return of([]);
  }
}
