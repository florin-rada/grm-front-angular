import { TestBed, ComponentFixture } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { Router, provideRouter } from '@angular/router';
import { TeamsPageComponent } from './teams-page.component';
import { TeamsService } from '../../services/teams.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { ApiError } from '../../../../core/api/api-error';

describe('TeamsPageComponent', () => {
  let fixture: ComponentFixture<TeamsPageComponent>;
  let svc: { list: ReturnType<typeof vi.fn>; create: ReturnType<typeof vi.fn> };
  let router: Router;
  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  beforeEach(() => {
    svc = { list: vi.fn(), create: vi.fn() };
    svc.list.mockReturnValue(
      of({
        items: [
          { team: { id: 1, name: 'Personal space', is_personal: true }, role: 'owner', member_count: 1, runner_count: 2 },
          { team: { id: 2, name: 'Platform', is_personal: false }, role: 'admin', member_count: 4, runner_count: 8 },
        ],
        page: 1,
        per_page: 25,
        total: 2,
      }),
    );
    TestBed.configureTestingModule({
      imports: [TeamsPageComponent],
      providers: [
        provideRouter([]),
        { provide: TeamsService, useValue: svc },
        { provide: NotificationService, useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn() } },
      ],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(TeamsPageComponent);
    fixture.detectChanges();
  });

  it('lists teams with a Personal badge, role and counts', () => {
    expect(svc.list).toHaveBeenCalledWith({ page: 1, per_page: 25 });
    expect(text()).toContain('Platform');
    expect(text()).toContain('Personal');
    expect(text()).toContain('admin');
  });

  it('opens a team on row click', () => {
    fixture.componentInstance.open(2);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/teams/2');
  });

  it('creates a team and reloads', () => {
    svc.create.mockReturnValue(of({}));
    fixture.componentInstance.openCreate();
    fixture.detectChanges();
    fixture.componentInstance.create({ name: 'New', description: '' });
    expect(svc.create).toHaveBeenCalledWith({ name: 'New', description: '' });
    expect(svc.list).toHaveBeenCalledTimes(2);
    expect(fixture.componentInstance.creating()).toBe(false);
  });

  it('shows a 409 name conflict inline in the form', () => {
    svc.create.mockReturnValue(throwError(() => new ApiError(409, 'conflict', 'team name already exists')));
    fixture.componentInstance.openCreate();
    fixture.detectChanges();
    fixture.componentInstance.create({ name: 'Platform', description: '' });
    fixture.detectChanges();
    expect(text()).toContain('team name already exists');
    expect(fixture.componentInstance.creating()).toBe(true);
  });
});
