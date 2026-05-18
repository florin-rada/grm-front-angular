import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { ActiveFilter } from '../models/filter.model';

@Injectable({ providedIn: 'root' })
export class FiltersService {
  private readonly _filters$ = new BehaviorSubject<ActiveFilter[]>([]);
  readonly activeFilters$ = this._filters$.asObservable();

  setFilter(field: string, value: string | number | null): void {
    const current = this._filters$.value.filter((f) => f.field !== field);
    if (value !== null && value !== '') {
      this._filters$.next([...current, { field, value }]);
    } else {
      this._filters$.next(current);
    }
  }

  clearFilter(field: string): void {
    this._filters$.next(this._filters$.value.filter((f) => f.field !== field));
  }

  clearAll(): void {
    this._filters$.next([]);
  }

  getFilter(field: string): ActiveFilter | undefined {
    return this._filters$.value.find((f) => f.field === field);
  }

  getSnapshot(): ActiveFilter[] {
    return this._filters$.value;
  }
}
