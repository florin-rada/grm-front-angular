import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { firstValueFrom } from 'rxjs';
import { FiltersService } from './filters.service';

describe('FiltersService', () => {
  let service: FiltersService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FiltersService);
  });

  it('setFilter("status", "active") then getFilter("status")?.value equals "active"', () => {
    service.setFilter('status', 'active');
    expect(service.getFilter('status')?.value).toBe('active');
  });

  it('setFilter("status", null) removes the filter', () => {
    service.setFilter('status', 'active');
    service.setFilter('status', null);
    expect(service.getFilter('status')).toBeUndefined();
  });

  it('clearAll() makes activeFilters$ emit empty array', async () => {
    service.setFilter('status', 'active');
    service.setFilter('team', 'Platform');
    service.clearAll();
    const filters = await firstValueFrom(service.activeFilters$);
    expect(filters).toEqual([]);
  });

  it('clearFilter("status") removes only status filter, leaves others', () => {
    service.setFilter('status', 'active');
    service.setFilter('team', 'Platform');
    service.clearFilter('status');
    expect(service.getFilter('status')).toBeUndefined();
    expect(service.getFilter('team')?.value).toBe('Platform');
  });
});
