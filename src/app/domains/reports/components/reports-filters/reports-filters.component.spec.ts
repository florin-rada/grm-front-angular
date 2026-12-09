import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { ReportsFiltersComponent } from './reports-filters.component';

describe('ReportsFiltersComponent', () => {
  const create = (scopeKind: 'all' | 'team' | 'runner') => {
    const f = TestBed.createComponent(ReportsFiltersComponent);
    f.componentRef.setInput('filter', {
      from: new Date(), to: new Date(), bucket: 'day', team_ids: [], runner_ids: [], project_ids: [],
      tags: [], statuses: [], branches: [], names: [],
    });
    f.componentRef.setInput('scopeKind', scopeKind);
    f.detectChanges();
    return f.nativeElement as HTMLElement;
  };
  const sel = (el: HTMLElement, label: string) => el.querySelector<HTMLSelectElement>(`select[aria-label="${label}"]`)!;

  it('disables the team/runner selects that the scope overrides', () => {
    expect(sel(create('team'), 'Filter by team').disabled).toBe(true);
    expect(sel(create('team'), 'Filter by runner').disabled).toBe(false);
    expect(sel(create('runner'), 'Filter by runner').disabled).toBe(true);
    expect(sel(create('all'), 'Filter by team').disabled).toBe(false);
  });
});
