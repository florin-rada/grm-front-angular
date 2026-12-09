import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { APP_CONFIG } from '../../core/tokens/app-config.token';
import { ExportService } from './export.service';

describe('ExportService', () => {
  let service: ExportService;
  let http: HttpTestingController;
  let anchors: HTMLAnchorElement[];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api/v1' } },
      ],
    });
    service = TestBed.inject(ExportService);
    http = TestBed.inject(HttpTestingController);
    anchors = [];
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      anchors.push(this);
    });
  });

  it('downloads using the server filename', () => {
    const d = new Date('2026-12-01T00:00:00Z');
    service.download('/export/jobs.csv', { from: d }, 'jobs.csv').subscribe();
    const req = http.expectOne((r) => r.url === '/api/v1/export/jobs.csv');
    expect(req.request.params.get('from')).toBe(d.toISOString());
    req.flush(new Blob(['a']), { headers: { 'Content-Disposition': 'attachment; filename="srv.csv"' } });
    expect(anchors[0].download).toBe('srv.csv');
  });

  it('falls back to the given name', () => {
    service.download('/export/jobs.csv', {}, 'jobs.csv').subscribe();
    http.expectOne('/api/v1/export/jobs.csv').flush(new Blob(['a']));
    expect(anchors[0].download).toBe('jobs.csv');
  });
});
