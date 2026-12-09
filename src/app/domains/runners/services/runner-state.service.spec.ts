import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { RunnerEditForm } from '../models/runner.model';
import { RunnerStateService } from './runner-state.service';

describe('RunnerStateService', () => {
  let s: RunnerStateService;
  beforeEach(() => {
    s = TestBed.inject(RunnerStateService);
  });

  it('displayStatus: paused wins, known statuses pass through, others are unknown', () => {
    expect(s.displayStatus({ paused: true, status: 'online' })).toBe('paused');
    expect(s.displayStatus({ paused: false, status: 'stale' })).toBe('stale');
    expect(s.displayStatus({ paused: false, status: 'weird' })).toBe('unknown');
    expect(s.displayStatus({})).toBe('unknown');
  });

  it('displayName falls back to Runner #<gitlab id>', () => {
    expect(s.displayName({ description: '  ', gitlab_runner_id: 42 })).toBe('Runner #42');
    expect(s.displayName({ description: ' build ', gitlab_runner_id: 42 })).toBe('build');
  });

  it('parseTags trims, drops empties and dedupes keeping order', () => {
    expect(s.parseTags(' docker, k8s,,docker ')).toEqual({ tags: ['docker', 'k8s'], error: null });
  });

  it('parseTags rejects more than 100 tags and tags over 255 characters', () => {
    const many = Array(101)
      .fill(0)
      .map((_, i) => 't' + i)
      .join(',');
    expect(s.parseTags(many).error).toBe('At most 100 tags.');
    expect(s.parseTags('a' + 'b'.repeat(255)).error).toBe('Tags can be at most 255 characters.');
  });

  const form = (over: Partial<RunnerEditForm> = {}): RunnerEditForm => ({
    description: 'a',
    tags: ['x'],
    run_untagged: true,
    locked: false,
    maximum_timeout: 3600,
    sync_active: true,
    ...over,
  });
  const runner = {
    description: 'a',
    tags: ['x'],
    run_untagged: true,
    locked: false,
    maximum_timeout: 3600,
    sync_active: true,
  };

  it('diff returns only changed fields', () => {
    expect(s.diff(runner, form({ tags: ['x', 'y'], locked: true }))).toEqual({ tags: ['x', 'y'], locked: true });
    expect(s.diff(runner, form())).toEqual({});
  });

  it('diff compares tags as ordered arrays', () => {
    expect(s.diff({ ...runner, tags: ['x', 'y'] }, form({ tags: ['y', 'x'] }))).toEqual({ tags: ['y', 'x'] });
  });

  it('diff treats missing runner fields as defaults', () => {
    expect(s.diff({}, form({ description: '', tags: [], run_untagged: false, maximum_timeout: null, sync_active: false })))
      .toEqual({});
  });
});
