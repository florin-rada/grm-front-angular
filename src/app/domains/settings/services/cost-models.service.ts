import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CostModel,
  CostModelCreate,
  CostModelType,
  CostModelUpdate,
  Page,
  PageRequest,
} from '../../../core/api/api.types';
import { ApiClientService } from '../../../core/services/api-client.service';

@Injectable({ providedIn: 'root' })
export class CostModelsService {
  private readonly api = inject(ApiClientService);

  list(q: { team_id?: number; type?: CostModelType }, p: PageRequest): Observable<Page<CostModel>> {
    return this.api.getPage<CostModel>('/cost_models', {
      team_id: q.team_id,
      type: q.type,
      page: p.page,
      per_page: p.per_page,
    });
  }

  create(input: CostModelCreate): Observable<CostModel> {
    return this.api.post<CostModel>('/cost_models', input);
  }

  /** The scope of a model never changes: only rate and currency are sent. */
  update(id: number, input: CostModelUpdate): Observable<CostModel> {
    return this.api.put<CostModel>(`/cost_models/${id}`, { rate: input.rate, currency: input.currency });
  }

  remove(id: number): Observable<void> {
    return this.api.delete(`/cost_models/${id}`);
  }
}
