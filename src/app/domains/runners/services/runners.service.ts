import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { delay } from 'rxjs/operators';
import { CostCalculationService } from '../../../shared/services/cost-calculation.service';
import { Runner, RunnerFilter } from '../models/runner.model';

const now = Date.now();
const hoursAgo = (h: number) => new Date(now - h * 3_600_000).toISOString();

@Injectable({ providedIn: 'root' })
export class RunnersService {
  private readonly costCalc = inject(CostCalculationService);

  private MOCK_RUNNERS: Runner[] = [
    { id: 'r-001', name: 'platform-runner-01', status: 'active', tags: ['docker', 'linux'], team: 'Platform', lastJobAt: hoursAgo(1), costMtd: 1240, ipAddress: '10.0.1.11', version: '17.0.1' },
    { id: 'r-002', name: 'platform-runner-02', status: 'idle', tags: ['docker', 'linux'], team: 'Platform', lastJobAt: hoursAgo(26), costMtd: 980, ipAddress: '10.0.1.12', version: '17.0.1' },
    { id: 'r-003', name: 'frontend-runner-01', status: 'active', tags: ['node', 'linux'], team: 'Frontend', lastJobAt: hoursAgo(2), costMtd: 530, ipAddress: '10.0.2.11', version: '16.11.0' },
    { id: 'r-004', name: 'frontend-runner-02', status: 'paused', tags: ['node', 'docker'], team: 'Frontend', lastJobAt: hoursAgo(48), costMtd: 210, ipAddress: '10.0.2.12', version: '16.11.0' },
    { id: 'r-005', name: 'backend-runner-01', status: 'active', tags: ['docker', 'k8s'], team: 'Backend', lastJobAt: hoursAgo(0.5), costMtd: 1850, ipAddress: '10.0.3.11', version: '17.0.1' },
    { id: 'r-006', name: 'backend-runner-02', status: 'active', tags: ['docker', 'k8s'], team: 'Backend', lastJobAt: hoursAgo(3), costMtd: 1760, ipAddress: '10.0.3.12', version: '17.0.1' },
    { id: 'r-007', name: 'backend-runner-03', status: 'idle', tags: ['k8s'], team: 'Backend', lastJobAt: hoursAgo(36), costMtd: 640, ipAddress: '10.0.3.13', version: '16.11.0' },
    { id: 'r-008', name: 'data-runner-01', status: 'active', tags: ['docker', 'gpu'], team: 'Data', lastJobAt: hoursAgo(1.5), costMtd: 2000, ipAddress: '10.0.4.11', version: '17.0.1' },
    { id: 'r-009', name: 'data-runner-02', status: 'idle', tags: ['gpu', 'linux'], team: 'Data', lastJobAt: hoursAgo(50), costMtd: 1900, ipAddress: '10.0.4.12', version: '17.0.1' },
    { id: 'r-010', name: 'data-runner-03', status: 'offline', tags: ['docker'], team: 'Data', lastJobAt: hoursAgo(72), costMtd: 120, ipAddress: '10.0.4.13', version: '16.10.0' },
    { id: 'r-011', name: 'security-runner-01', status: 'active', tags: ['docker', 'linux', 'sast'], team: 'Security', lastJobAt: hoursAgo(4), costMtd: 870, ipAddress: '10.0.5.11', version: '17.0.1' },
    { id: 'r-012', name: 'security-runner-02', status: 'paused', tags: ['sast', 'dast'], team: 'Security', lastJobAt: hoursAgo(60), costMtd: 340, ipAddress: '10.0.5.12', version: '16.11.0' },
    { id: 'r-013', name: 'platform-runner-03', status: 'active', tags: ['windows'], team: 'Platform', lastJobAt: hoursAgo(6), costMtd: 760, ipAddress: '10.0.1.13', version: '17.0.1' },
    { id: 'r-014', name: 'platform-runner-04', status: 'offline', tags: ['windows'], team: 'Platform', lastJobAt: hoursAgo(68), costMtd: 50, ipAddress: '10.0.1.14', version: '16.10.0' },
    { id: 'r-015', name: 'frontend-runner-03', status: 'active', tags: ['node', 'linux', 'docker'], team: 'Frontend', lastJobAt: hoursAgo(1), costMtd: 490, ipAddress: '10.0.2.13', version: '17.0.1' },
    { id: 'r-016', name: 'backend-runner-04', status: 'idle', tags: ['docker'], team: 'Backend', lastJobAt: hoursAgo(30), costMtd: 380, ipAddress: '10.0.3.14', version: '16.11.0' },
    { id: 'r-017', name: 'data-runner-04', status: 'active', tags: ['docker', 'gpu', 'k8s'], team: 'Data', lastJobAt: hoursAgo(2), costMtd: 1970, ipAddress: '10.0.4.14', version: '17.0.1' },
    { id: 'r-018', name: 'security-runner-03', status: 'active', tags: ['docker', 'sast'], team: 'Security', lastJobAt: hoursAgo(5), costMtd: 650, ipAddress: '10.0.5.13', version: '17.0.1' },
    { id: 'r-019', name: 'platform-runner-05', status: 'idle', tags: ['docker', 'linux'], team: 'Platform', lastJobAt: hoursAgo(28), costMtd: 820, ipAddress: '10.0.1.15', version: '17.0.1' },
    { id: 'r-020', name: 'backend-runner-05', status: 'paused', tags: ['k8s', 'docker'], team: 'Backend', lastJobAt: hoursAgo(55), costMtd: 290, ipAddress: '10.0.3.15', version: '16.11.0' },
  ];

  getRunners(filter?: RunnerFilter, pagination?: PaginationParams): Observable<PaginatedResponse<Runner>> {
    let results = [...this.MOCK_RUNNERS];

    if (filter?.status) {
      results = results.filter(r => r.status === filter.status);
    }
    if (filter?.team) {
      results = results.filter(r => r.team === filter.team);
    }
    if (filter?.tag) {
      results = results.filter(r => r.tags.includes(filter.tag!));
    }
    if (filter?.search) {
      const q = filter.search.toLowerCase();
      results = results.filter(r =>
        r.name.toLowerCase().includes(q) || r.id.toLowerCase().includes(q)
      );
    }

    const total = results.length;
    const page = pagination?.page ?? 1;
    const pageSize = pagination?.pageSize ?? 10;
    const start = (page - 1) * pageSize;
    const items = results.slice(start, start + pageSize);

    return of({ items, total, page, pageSize }).pipe(delay(500));
  }

  getRunnerById(id: string): Observable<Runner> {
    const runner = this.MOCK_RUNNERS.find(r => r.id === id);
    if (!runner) throw new Error(`Runner ${id} not found`);
    return of(runner).pipe(delay(200));
  }

  pauseRunner(id: string): Observable<void> {
    const runner = this.MOCK_RUNNERS.find(r => r.id === id);
    if (runner) runner.status = 'paused';
    return of(undefined).pipe(delay(300));
  }

  unpauseRunner(id: string): Observable<void> {
    const runner = this.MOCK_RUNNERS.find(r => r.id === id);
    if (runner) runner.status = 'active';
    return of(undefined).pipe(delay(300));
  }

  updateTags(id: string, tags: string[]): Observable<void> {
    const runner = this.MOCK_RUNNERS.find(r => r.id === id);
    if (runner) runner.tags = tags;
    return of(undefined).pipe(delay(300));
  }

  updateOwnership(id: string, team: string): Observable<void> {
    const runner = this.MOCK_RUNNERS.find(r => r.id === id);
    if (runner) runner.team = team;
    return of(undefined).pipe(delay(300));
  }
}

// Temporary local types; replaced by Page<T>/PageRequest when this domain is migrated.
export interface PaginationParams {
  page: number;
  pageSize: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
