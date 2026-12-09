import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { of } from 'rxjs';
import { OwnershipService } from './ownership.service';
import { RunnersService } from '../../runners/services/runners.service';
import { TeamsService } from '../../teams/services/teams.service';
import { RunnerView } from '../../../core/api/api.types';

describe('OwnershipService', () => {
  let service: OwnershipService;
  let runners: { list: ReturnType<typeof vi.fn>; setSyncUser: ReturnType<typeof vi.fn> };
  let teams: { listMembers: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    runners = { list: vi.fn(), setSyncUser: vi.fn() };
    teams = { listMembers: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: RunnersService, useValue: runners },
        { provide: TeamsService, useValue: teams },
      ],
    });
    service = TestBed.inject(OwnershipService);
  });

  it('lists runners without filters', () => {
    const page = { items: [], page: 1, per_page: 25, total: 0 };
    runners.list.mockReturnValue(of(page));
    let result: unknown;
    service.runners({ page: 1, per_page: 25 }).subscribe((p) => (result = p));
    expect(runners.list).toHaveBeenCalledWith({}, { page: 1, per_page: 25 });
    expect(result).toBe(page);
  });

  it('syncCandidates is the union of team members deduped by user_id', () => {
    teams.listMembers.mockImplementation((teamId: number) =>
      of({
        items: teamId === 1 ? [{ user_id: 7, username: 'a' }, { user_id: 8, username: 'b' }] : [{ user_id: 8, username: 'b' }, { user_id: 9, username: 'c' }],
        page: 1,
        per_page: 100,
        total: 2,
      }),
    );
    let result: unknown;
    service.syncCandidates({ id: 5, teams: [{ id: 1 }, { id: 2 }] } as RunnerView).subscribe((m) => (result = m));
    expect((result as { user_id: number }[]).map((m) => m.user_id)).toEqual([7, 8, 9]);
  });

  it('requests the members of a shared team once for several runners', () => {
    teams.listMembers.mockReturnValue(of({ items: [{ user_id: 7 }], page: 1, per_page: 100, total: 1 }));
    service.syncCandidates({ id: 5, teams: [{ id: 1 }] } as RunnerView).subscribe();
    service.syncCandidates({ id: 6, teams: [{ id: 1 }] } as RunnerView).subscribe();
    expect(teams.listMembers).toHaveBeenCalledTimes(1);
  });

  it('syncCandidates is empty for a runner without teams', () => {
    let result: unknown;
    service.syncCandidates({ id: 5, teams: [] } as RunnerView).subscribe((m) => (result = m));
    expect(result).toEqual([]);
    expect(teams.listMembers).not.toHaveBeenCalled();
  });

  it('setSyncUser delegates', () => {
    runners.setSyncUser.mockReturnValue(of(undefined));
    service.setSyncUser(5, 7).subscribe();
    expect(runners.setSyncUser).toHaveBeenCalledWith(5, 7);
  });
});
