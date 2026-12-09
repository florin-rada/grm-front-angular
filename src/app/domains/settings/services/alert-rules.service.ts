import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AlertRule, AlertRuleCreate, AlertRuleUpdate, Page, PageRequest } from '../../../core/api/api.types';
import { ApiClientService } from '../../../core/services/api-client.service';

@Injectable({ providedIn: 'root' })
export class AlertRulesService {
  private readonly api = inject(ApiClientService);

  list(p: PageRequest): Observable<Page<AlertRule>> {
    return this.api.getPage<AlertRule>('/alert_rules', { page: p.page, per_page: p.per_page });
  }

  create(input: AlertRuleCreate): Observable<AlertRule> {
    return this.api.post<AlertRule>('/alert_rules', input);
  }

  /** Always sends all three fields: the server only changes `team_id`/`threshold` when present, and `null` clears. */
  update(id: number, input: AlertRuleUpdate): Observable<AlertRule> {
    return this.api.put<AlertRule>(`/alert_rules/${id}`, {
      enabled: input.enabled,
      team_id: input.team_id ?? null,
      threshold: input.threshold ?? null,
    });
  }

  remove(id: number): Observable<void> {
    return this.api.delete(`/alert_rules/${id}`);
  }
}
