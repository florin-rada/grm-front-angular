import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { RunnerJobsService } from './runner-jobs.service';
import { APP_CONFIG } from '../../../core/tokens/app-config.token';

describe('RunnerJobsService', () => {
  let service: RunnerJobsService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api/v1' } },
      ],
    });
    service = TestBed.inject(RunnerJobsService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('search repeats status and sends order and paging', () => {
    let result: unknown;
    service
      .search(4, { name: 'build', statuses: ['failed', 'canceled'], order: 'desc' }, { page: 1, per_page: 25 })
      .subscribe((p) => (result = p));
    const req = http.expectOne(
      '/api/v1/runners/4/jobs?name=build&status=failed&status=canceled&order=desc&page=1&per_page=25',
    );
    req.flush({ data: [{ id: 1 }], meta: { page: 1, per_page: 25, total: 1 } });
    expect(result).toEqual({ items: [{ id: 1 }], page: 1, per_page: 25, total: 1 });
  });

  it('search sends created range as ISO dates', () => {
    service
      .search(4, { created_from: new Date('2026-12-01T00:00:00Z'), order: 'asc' }, { page: 2, per_page: 10 })
      .subscribe();
    http
      .expectOne('/api/v1/runners/4/jobs?created_from=2026-12-01T00:00:00.000Z&order=asc&page=2&per_page=10')
      .flush({ data: [], meta: { page: 2, per_page: 10, total: 0 } });
  });

  it('listPipelines sends status, ref and range', () => {
    service
      .listPipelines(4, { status: 'failed', ref: 'main', from: new Date('2026-12-01T00:00:00Z') }, { page: 1, per_page: 25 })
      .subscribe();
    http
      .expectOne('/api/v1/runners/4/pipelines?status=failed&ref=main&from=2026-12-01T00:00:00.000Z&page=1&per_page=25')
      .flush({ data: [], meta: { page: 1, per_page: 25, total: 0 } });
  });

  it('getPipeline emits the detail', () => {
    let result: unknown;
    service.getPipeline(12).subscribe((d) => (result = d));
    http.expectOne('/api/v1/pipelines/12').flush({ data: { pipeline: { id: 12 }, project: null, jobs: [] } });
    expect(result).toEqual({ pipeline: { id: 12 }, project: null, jobs: [] });
  });
});
