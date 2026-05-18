import { TestBed, ComponentFixture } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { DashboardPageComponent } from './dashboard-page.component';
import { DashboardService } from '../../services/dashboard.service';
import { DashboardData } from '../../models/dashboard.model';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

const mockDashboardData: DashboardData = {
  kpis: {
    totalRunners: 42,
    activeRunners: 28,
    totalCostMtd: 18420.5,
    avgJobDurationSeconds: 185,
  },
  costTrend: [{ name: 'Cost (USD)', series: [{ name: '2024-01-01', value: 500 }] }],
  topOffenders: [
    { runnerId: 'r-001', runnerName: 'runner-prod-01', cost: 3210.4, jobCount: 842, team: 'Platform' },
  ],
  costByTeam: [{ name: 'Platform', value: 6200 }],
  insights: [],
};

describe('DashboardPageComponent', () => {
  let fixture: ComponentFixture<DashboardPageComponent>;
  let mockDashboardService: { getDashboardData: ReturnType<typeof vi.fn> };

  function setup(serviceOverride: { getDashboardData: ReturnType<typeof vi.fn> }): void {
    TestBed.configureTestingModule({
      imports: [DashboardPageComponent],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        { provide: DashboardService, useValue: serviceOverride },
      ],
    });
    fixture = TestBed.createComponent(DashboardPageComponent);
  }

  it('after data emits, fixture has no app-page-spinner in the DOM', () => {
    mockDashboardService = { getDashboardData: vi.fn().mockReturnValue(of(mockDashboardData)) };
    setup(mockDashboardService);
    fixture.detectChanges();

    const spinner = fixture.nativeElement.querySelector('app-page-spinner');
    expect(spinner).toBeNull();
  });

  it('when service throws error, app-error-state is in the DOM', () => {
    mockDashboardService = {
      getDashboardData: vi.fn().mockReturnValue(throwError(() => new Error('Server error'))),
    };
    setup(mockDashboardService);
    fixture.detectChanges();

    const errorState = fixture.nativeElement.querySelector('app-error-state');
    expect(errorState).not.toBeNull();
  });
});
