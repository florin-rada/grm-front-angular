import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { firstValueFrom } from 'rxjs';
import { FiltersService } from './filters.service';

const now = new Date('2026-12-09T12:00:00Z');

describe('FiltersService', () => {
  let service: FiltersService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FiltersService);
    service.reset(now);
  });

  it('reset defaults to last 30 days, day bucket', () => {
    const f = service.filter();
    expect(f.to.toISOString()).toBe('2026-12-09T12:00:00.000Z');
    expect(f.from.toISOString()).toBe('2026-11-09T12:00:00.000Z');
    expect(f.bucket).toBe('day');
    expect(f.team_ids).toEqual([]);
  });

  it('applyPreset 7d moves from', () => {
    service.applyPreset('7d', now);
    expect(service.filter().from.toISOString()).toBe('2026-12-02T12:00:00.000Z');
  });

  it('a preset window moves with the clock, an absolute range stays fixed', () => {
    const f = service.filter();
    const later = new Date(now.getTime() + 3_600_000);
    expect(service.resolve(f, later).to.toISOString()).toBe(later.toISOString());
    expect(service.resolve(f, later).from.toISOString()).toBe('2026-11-09T13:00:00.000Z');
    service.update({ from: new Date('2026-12-01T00:00:00Z'), to: new Date('2026-12-02T00:00:00Z') });
    expect(service.filter().preset).toBeNull();
    expect(service.resolve(service.filter(), later).to.toISOString()).toBe('2026-12-02T00:00:00.000Z');
    service.applyPreset('7d', now);
    expect(service.filter().preset).toBe('7d');
  });

  it('update patches and filter$ emits the latest', async () => {
    service.update({ team_ids: [3] });
    expect((await firstValueFrom(service.filter$)).team_ids).toEqual([3]);
  });

  it('validate rejects from >= to', () => {
    const f = service.filter();
    expect(service.validate({ ...f, from: f.to })).toBe('Start must be before end.');
  });

  it('validate rejects windows over 366 days', () => {
    const f = service.filter();
    expect(
      service.validate({
        ...f,
        from: new Date('2025-12-01T00:00:00Z'),
        to: new Date('2026-12-09T00:00:00Z'),
      }),
    ).toBe('The time window can be at most 366 days.');
  });

  it('validate accepts the default filter', () => {
    expect(service.validate(service.filter())).toBeNull();
  });

  it('toQueryParams maps arrays to singular keys', () => {
    const f = { ...service.filter(), team_ids: [3], tags: ['docker', 'k8s'], statuses: ['failed' as const] };
    expect(service.toQueryParams(f)).toEqual({
      from: f.from,
      to: f.to,
      bucket: 'day',
      team_id: [3],
      runner_id: [],
      project_id: [],
      tag: ['docker', 'k8s'],
      status: ['failed'],
      branch: [],
      name: [],
    });
  });

  it('toQueryParams can omit keys', () => {
    expect('bucket' in service.toQueryParams(service.filter(), ['bucket'])).toBe(false);
  });
});
