import { TestBed, ComponentFixture } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { provideRouter } from '@angular/router';
import { InsightsPageComponent } from './insights-page.component';
import { InsightsService } from '../../services/insights.service';
import { InsightView } from '../../models/insight-view.model';
import { NotificationService } from '../../../../core/services/notification.service';
import { PermissionService } from '../../../../core/services/permission.service';
import { FilterOptionsService } from '../../../../shared/services/filter-options.service';
import { ApiError } from '../../../../core/api/api-error';

const view = (id: number): InsightView => ({
  insight: { id, runner_id: 3, type: 'idle', severity: 'info', detected_at: new Date().toISOString() },
  view: { title: `Idle runner ${id}`, why: 'why', action: 'act', severityRank: 2 },
});

describe('InsightsPageComponent', () => {
  let fixture: ComponentFixture<InsightsPageComponent>;
  let service: { list: ReturnType<typeof vi.fn>; resolve: ReturnType<typeof vi.fn> };
  let notification: { info: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn>; success: ReturnType<typeof vi.fn> };

  const setup = (items: InsightView[]) => {
    service.list.mockReturnValue(of({ items, page: 1, per_page: 25, total: items.length }));
    fixture = TestBed.createComponent(InsightsPageComponent);
    fixture.detectChanges();
  };
  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';
  const clickResolve = () => {
    ((fixture.nativeElement as HTMLElement).querySelector('app-insight-card button') as HTMLButtonElement).click();
    fixture.detectChanges();
  };

  beforeEach(() => {
    service = { list: vi.fn(), resolve: vi.fn() };
    notification = { info: vi.fn(), error: vi.fn(), success: vi.fn() };
    TestBed.configureTestingModule({
      imports: [InsightsPageComponent],
      providers: [
        provideRouter([]),
        { provide: InsightsService, useValue: service },
        { provide: NotificationService, useValue: notification },
        { provide: PermissionService, useValue: { isAdminOfAnyTeam: () => true } },
        { provide: FilterOptionsService, useValue: { runners: () => of([]) } },
      ],
    });
  });

  it('loads open insights with the default page size', () => {
    setup([view(1)]);
    expect(service.list).toHaveBeenCalledWith(
      { status: 'open', types: [], severities: [], runner_ids: [] },
      { page: 1, per_page: 25 },
    );
    expect(text()).toContain('Idle runner 1');
  });

  it('shows the healthy empty state', () => {
    setup([]);
    expect(text()).toContain('No open insights. Your runners look healthy.');
  });

  it('removes the card after a successful resolve under the open filter', () => {
    setup([view(1)]);
    service.resolve.mockReturnValue(of(view(1)));
    clickResolve();
    expect(service.resolve).toHaveBeenCalledWith(1);
    expect(text()).not.toContain('Idle runner 1');
  });

  it('on 409 keeps the card, informs and reloads', () => {
    setup([view(1)]);
    service.resolve.mockReturnValue(throwError(() => new ApiError(409, 'conflict' as never, 'conflict')));
    clickResolve();
    expect(notification.info).toHaveBeenCalledWith('Already resolved.');
    expect(service.list).toHaveBeenCalledTimes(2);
    expect(text()).toContain('Idle runner 1');
  });

  it('on 403 shows the API message as an error toast', () => {
    setup([view(1)]);
    service.resolve.mockReturnValue(throwError(() => new ApiError(403, 'forbidden' as never, 'Not allowed')));
    clickResolve();
    expect(notification.error).toHaveBeenCalledWith('Not allowed');
  });

  it('also shows the API message for 404 and 422', () => {
    for (const status of [404, 422]) {
      setup([view(1)]);
      notification.error.mockClear();
      service.resolve.mockReturnValue(throwError(() => new ApiError(status, 'x' as never, `msg ${status}`)));
      clickResolve();
      expect(notification.error).toHaveBeenCalledWith(`msg ${status}`);
      fixture.destroy();
    }
  });

  it('changing a filter resets to page 1 and reloads', () => {
    setup([view(1)]);
    fixture.componentInstance.onQueryChange({ status: 'all', types: ['idle'], severities: [], runner_ids: [] });
    expect(service.list).toHaveBeenLastCalledWith(
      { status: 'all', types: ['idle'], severities: [], runner_ids: [] },
      { page: 1, per_page: 25 },
    );
  });
});
