import { TestBed, ComponentFixture } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { of } from 'rxjs';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { RunnersPageComponent } from './runners-page.component';
import { RunnersService } from '../../services/runners.service';
import { RunnerInsightsService } from '../../services/runner-insights.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { provideRouter } from '@angular/router';
import { Runner } from '../../models/runner.model';

const mockRunner: Runner = {
  id: 'r-001',
  name: 'platform-runner-01',
  status: 'active',
  tags: ['docker', 'linux'],
  team: 'Platform',
  lastJobAt: new Date().toISOString(),
  costMtd: 1240,
  ipAddress: '10.0.1.11',
  version: '17.0.1',
};

describe('RunnersPageComponent', () => {
  let fixture: ComponentFixture<RunnersPageComponent>;
  let mockRunnersService: {
    getRunners: ReturnType<typeof vi.fn>;
    pauseRunner: ReturnType<typeof vi.fn>;
    unpauseRunner: ReturnType<typeof vi.fn>;
    updateTags: ReturnType<typeof vi.fn>;
  };
  let mockRunnerInsightsService: { getRunnerInsights: ReturnType<typeof vi.fn> };
  let mockNotificationService: { error: ReturnType<typeof vi.fn>; success: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockRunnersService = {
      getRunners: vi.fn().mockReturnValue(
        of({ items: [mockRunner], total: 1, page: 1, pageSize: 10 }),
      ),
      pauseRunner: vi.fn().mockReturnValue(of(undefined)),
      unpauseRunner: vi.fn().mockReturnValue(of(undefined)),
      updateTags: vi.fn().mockReturnValue(of(undefined)),
    };

    mockRunnerInsightsService = {
      getRunnerInsights: vi.fn().mockReturnValue(of([])),
    };

    mockNotificationService = {
      error: vi.fn(),
      success: vi.fn(),
    };

    TestBed.configureTestingModule({
      imports: [RunnersPageComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        provideRouter([]),
        { provide: RunnersService, useValue: mockRunnersService },
        { provide: RunnerInsightsService, useValue: mockRunnerInsightsService },
        { provide: NotificationService, useValue: mockNotificationService },
      ],
    });

    fixture = TestBed.createComponent(RunnersPageComponent);
  });

  it('after init, runner-table is present in DOM', () => {
    fixture.detectChanges();
    const table = fixture.nativeElement.querySelector('app-runner-table');
    expect(table).not.toBeNull();
  });

  it('onPause("r-001") calls mockRunnersService.pauseRunner("r-001")', () => {
    fixture.detectChanges();
    fixture.componentInstance.onPause('r-001');
    expect(mockRunnersService.pauseRunner).toHaveBeenCalledWith('r-001');
  });
});
