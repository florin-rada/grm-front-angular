import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import {
  Breakdown,
  Job,
  Page,
  PageRequest,
  ProjectReport,
  RunnerReport,
  SummaryReport,
  TagsReport,
  TeamReport,
} from '../../../core/api/api.types';
import { ApiClientService, QueryParams } from '../../../core/services/api-client.service';
import { ReportFilter } from '../../../shared/models/report-filter.model';
import { ExportService } from '../../../shared/services/export.service';
import { FiltersService } from '../../../shared/services/filters.service';
import { ReportScope, ReportView } from '../models/report.model';

@Injectable({ providedIn: 'root' })
export class ReportsService {
  private readonly api = inject(ApiClientService);
  private readonly filters = inject(FiltersService);
  private readonly exporter = inject(ExportService);

  summary(f: ReportFilter): Observable<SummaryReport> {
    return this.api.get<SummaryReport>('/reports/summary', this.filters.toQueryParams(f));
  }

  runnerReport(id: number, f: ReportFilter): Observable<RunnerReport> {
    return this.api.get<RunnerReport>(`/reports/runners/${id}`, this.filters.toQueryParams(f, ['runner_ids']));
  }

  teamReport(id: number, f: ReportFilter): Observable<TeamReport> {
    return this.api.get<TeamReport>(`/reports/teams/${id}`, this.filters.toQueryParams(f, ['team_ids']));
  }

  projectReport(id: number, f: ReportFilter): Observable<ProjectReport> {
    return this.api.get<ProjectReport>(`/reports/projects/${id}`, this.filters.toQueryParams(f, ['project_ids']));
  }

  tags(f: ReportFilter): Observable<Breakdown[]> {
    return this.api
      .get<TagsReport>('/reports/tags', this.filters.toQueryParams(f))
      .pipe(map((r) => r.by_tag ?? []));
  }

  /** Loads the report for a scope in one normalised shape. The path id replaces the matching filter key. */
  load(scope: ReportScope, f: ReportFilter): Observable<ReportView> {
    switch (scope.kind) {
      case 'all':
        return this.summary(f).pipe(
          map((r) => ({
            label: 'All runners',
            totals: r.totals ?? {},
            series: r.series ?? [],
            by_status: r.by_status ?? r.totals?.status_counts ?? {},
            by_runner: null,
            runner_count: r.runner_count ?? null,
          })),
        );
      case 'runner':
        return this.runnerReport(scope.id, f).pipe(
          map((r) => ({
            label: r.runner?.description || `Runner #${scope.id}`,
            totals: r.totals ?? {},
            series: r.series ?? [],
            by_status: r.totals?.status_counts ?? {},
            by_runner: null,
            runner_count: 1,
          })),
        );
      case 'team':
        return this.teamReport(scope.id, f).pipe(
          map((r) => ({
            label: r.team?.name || `Team #${scope.id}`,
            totals: r.totals ?? {},
            series: r.series ?? [],
            by_status: r.totals?.status_counts ?? {},
            by_runner: r.by_runner ?? [],
            runner_count: (r.by_runner ?? []).length,
          })),
        );
      case 'project':
        return this.projectReport(scope.id, f).pipe(
          map((r) => ({
            label: r.project?.path_with_namespace || r.project?.name || `Project #${scope.id}`,
            totals: r.totals ?? {},
            series: r.series ?? [],
            by_status: r.totals?.status_counts ?? {},
            by_runner: r.by_runner ?? [],
            runner_count: (r.by_runner ?? []).length,
          })),
        );
    }
  }

  searchJobs(f: ReportFilter, p: PageRequest): Observable<Page<Job>> {
    const params: QueryParams = { ...this.filters.toQueryParams(f, ['bucket']), page: p.page, per_page: p.per_page };
    return this.api.getPage<Job>('/statistics', params);
  }

  exportJobs(f: ReportFilter, format: 'csv' | 'json'): Observable<void> {
    return this.exporter.download(`/export/jobs.${format}`, this.filters.toQueryParams(f, ['bucket']), `jobs.${format}`);
  }
}
