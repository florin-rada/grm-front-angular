import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Job, Page, PageRequest, Pipeline, PipelineDetail } from '../../../core/api/api.types';
import { ApiClientService } from '../../../core/services/api-client.service';
import { JobSearch, PipelineSearch } from '../models/runner.model';

@Injectable({ providedIn: 'root' })
export class RunnerJobsService {
  private readonly api = inject(ApiClientService);

  search(runnerId: number, q: JobSearch, p: PageRequest): Observable<Page<Job>> {
    return this.api.getPage<Job>(`/runners/${runnerId}/jobs`, {
      name: q.name,
      stage: q.stage,
      branch: q.branch,
      status: q.statuses,
      created_from: q.created_from,
      created_to: q.created_to,
      order: q.order,
      page: p.page,
      per_page: p.per_page,
    });
  }

  listPipelines(runnerId: number, q: PipelineSearch, p: PageRequest): Observable<Page<Pipeline>> {
    return this.api.getPage<Pipeline>(`/runners/${runnerId}/pipelines`, {
      status: q.status,
      ref: q.ref,
      from: q.from,
      to: q.to,
      page: p.page,
      per_page: p.per_page,
    });
  }

  getPipeline(id: number): Observable<PipelineDetail> {
    return this.api.get<PipelineDetail>(`/pipelines/${id}`);
  }
}
