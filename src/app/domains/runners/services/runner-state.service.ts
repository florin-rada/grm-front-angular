import { Injectable } from '@angular/core';
import { Runner, RunnerUpdate, RunnerView } from '../../../core/api/api.types';
import { RunnerDisplayStatus, RunnerEditForm } from '../models/runner.model';

const MAX_TAGS = 100;
const MAX_TAG_LENGTH = 255;
const KNOWN: readonly string[] = ['online', 'offline', 'stale', 'never_contacted'];

@Injectable({ providedIn: 'root' })
export class RunnerStateService {
  displayStatus(r: Pick<Runner, 'paused' | 'status'>): RunnerDisplayStatus {
    if (r.paused) return 'paused';
    return r.status !== undefined && KNOWN.includes(r.status) ? (r.status as RunnerDisplayStatus) : 'unknown';
  }

  displayName(r: Pick<Runner, 'description' | 'gitlab_runner_id'>): string {
    const d = r.description?.trim();
    return d ? d : `Runner #${r.gitlab_runner_id}`;
  }

  parseTags(input: string): { tags: string[]; error: string | null } {
    const tags = [...new Set(input.split(',').map((t) => t.trim()).filter((t) => t.length > 0))];
    if (tags.length > MAX_TAGS) return { tags, error: 'At most 100 tags.' };
    if (tags.some((t) => t.length > MAX_TAG_LENGTH)) return { tags, error: 'Tags can be at most 255 characters.' };
    return { tags, error: null };
  }

  /** Only the fields of `form` that differ from `original`. */
  diff(original: Partial<RunnerView>, form: RunnerEditForm): RunnerUpdate {
    const patch: RunnerUpdate = {};
    if (form.description !== (original.description ?? '')) patch.description = form.description;
    const tags = original.tags ?? [];
    if (form.tags.length !== tags.length || form.tags.some((t, i) => t !== tags[i])) patch.tags = form.tags;
    if (form.run_untagged !== (original.run_untagged ?? false)) patch.run_untagged = form.run_untagged;
    if (form.locked !== (original.locked ?? false)) patch.locked = form.locked;
    if (form.maximum_timeout !== null && form.maximum_timeout !== (original.maximum_timeout ?? null)) {
      patch.maximum_timeout = form.maximum_timeout;
    }
    if (form.sync_active !== (original.sync_active ?? false)) patch.sync_active = form.sync_active;
    return patch;
  }
}
