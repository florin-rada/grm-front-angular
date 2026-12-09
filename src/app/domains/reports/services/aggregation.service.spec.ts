import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { AggregationService } from './aggregation.service';
import { ReportView } from '../models/report.model';

describe('AggregationService', () => {
  let service: AggregationService;
  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AggregationService);
  });

  it('statusBreakdown sorts by count desc with one-decimal percent', () => {
    expect(service.statusBreakdown({ success: 40, failed: 3, canceled: 7 })).toEqual([
      { status: 'success', count: 40, percent: 80 },
      { status: 'canceled', count: 7, percent: 14 },
      { status: 'failed', count: 3, percent: 6 },
    ]);
  });

  it('statusBreakdown rounds to one decimal', () => {
    expect(service.statusBreakdown({ a: 1, b: 2 }).map((s) => s.percent)).toEqual([66.7, 33.3]);
  });

  it('statusBreakdown of nothing is empty', () => {
    expect(service.statusBreakdown({})).toEqual([]);
  });

  it('statusBreakdown of all zero counts has zero percent', () => {
    expect(service.statusBreakdown({ success: 0 })).toEqual([{ status: 'success', count: 0, percent: 0 }]);
  });

  it('toSummary maps totals and the runner count', () => {
    const view: ReportView = {
      label: 'All runners',
      totals: { job_count: 50, failure_rate: 0.0698, avg_duration_seconds: 120.5, duration_seconds: 6025 },
      series: [],
      by_status: {},
      by_runner: null,
      runner_count: 3,
    };
    expect(service.toSummary(view)).toEqual({
      jobCount: 50,
      failureRatePct: 7,
      avgDurationSeconds: 120.5,
      totalDurationSeconds: 6025,
      runnerCount: 3,
    });
  });

  it('toSummary tolerates missing fields', () => {
    const view: ReportView = { label: 'x', totals: {}, series: [], by_status: {}, by_runner: null, runner_count: null };
    expect(service.toSummary(view)).toEqual({
      jobCount: 0,
      failureRatePct: 0,
      avgDurationSeconds: 0,
      totalDurationSeconds: 0,
      runnerCount: null,
    });
  });

  it('volumeSeries makes Jobs and Failed series', () => {
    expect(
      service.volumeSeries([{ bucket_start: '2026-12-01T00:00:00Z', job_count: 10, status_counts: { failed: 2 } }], 'day'),
    ).toEqual([
      { name: 'Jobs', series: [{ name: '2026-12-01', value: 10 }] },
      { name: 'Failed', series: [{ name: '2026-12-01', value: 2 }] },
    ]);
  });

  it('volumeSeries counts a missing failed count as zero', () => {
    const [, failed] = service.volumeSeries([{ bucket_start: '2026-12-01T00:00:00Z', job_count: 1 }], 'day');
    expect(failed.series[0].value).toBe(0);
  });

  it('avgDurationBars labels each bucket', () => {
    expect(
      service.avgDurationBars(
        [
          { bucket_start: '2026-12-01T00:00:00Z', avg_duration_seconds: 30 },
          { bucket_start: '2026-12-02T00:00:00Z' },
        ],
        'day',
      ),
    ).toEqual([
      { name: '2026-12-01', value: 30 },
      { name: '2026-12-02', value: 0 },
    ]);
  });

  it('tagBubbles uses job count, failure percent and average duration', () => {
    expect(
      service.tagBubbles([
        { key: 'docker', label: 'docker', stats: { job_count: 20, failure_rate: 0.125, avg_duration_seconds: 90 } },
        { key: 'gpu', stats: {} },
      ]),
    ).toEqual([
      { name: 'docker', series: [{ name: 'docker', x: 20, y: 12.5, r: 90 }] },
      { name: 'gpu', series: [{ name: 'gpu', x: 0, y: 0, r: 0 }] },
    ]);
  });
});
