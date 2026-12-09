import { Injectable, effect, inject, untracked } from '@angular/core';
import { SessionStore } from '../../core/services/session.store';
import { FilterOptionsService } from './filter-options.service';
import { FiltersService } from './filters.service';

/**
 * Drops per-user UI data (cached filter options, the shared report filter) whenever the
 * signed-in user changes, including to nobody: logout and the 401 path both end up here.
 * Instantiated at startup (see app.config.ts).
 */
@Injectable({ providedIn: 'root' })
export class SessionScopeService {
  private readonly session = inject(SessionStore);
  private readonly filterOptions = inject(FilterOptionsService);
  private readonly filters = inject(FiltersService);
  private seen: number | null | undefined;

  constructor() {
    effect(() => {
      const id = this.session.user()?.id ?? null;
      untracked(() => {
        if (this.seen !== undefined && this.seen !== id) {
          this.filterOptions.invalidate();
          this.filters.reset();
        }
        this.seen = id;
      });
    });
  }
}
