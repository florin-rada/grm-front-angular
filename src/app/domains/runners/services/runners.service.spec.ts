import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { firstValueFrom } from 'rxjs';
import { RunnersService } from './runners.service';

describe('RunnersService', () => {
  let service: RunnersService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(RunnersService);
  });

  it('getRunners() returns PaginatedResponse with items and total', async () => {
    const result = await firstValueFrom(service.getRunners());
    expect(result).toHaveProperty('items');
    expect(result).toHaveProperty('total');
    expect(Array.isArray(result.items)).toBe(true);
    expect(result.total).toBeGreaterThan(0);
  });

  it('getRunners({ status: "active" }) returns only runners with status "active"', async () => {
    const result = await firstValueFrom(service.getRunners({ status: 'active' }));
    expect(result.items.length).toBeGreaterThan(0);
    for (const runner of result.items) {
      expect(runner.status).toBe('active');
    }
  });

  it('pauseRunner("r-001") then getRunnerById("r-001") returns runner with status "paused"', async () => {
    await firstValueFrom(service.pauseRunner('r-001'));
    const runner = await firstValueFrom(service.getRunnerById('r-001'));
    expect(runner.status).toBe('paused');
  });

  it('unpauseRunner("r-001") (after pausing) sets status back to "active"', async () => {
    await firstValueFrom(service.pauseRunner('r-001'));
    await firstValueFrom(service.unpauseRunner('r-001'));
    const runner = await firstValueFrom(service.getRunnerById('r-001'));
    expect(runner.status).toBe('active');
  });

  it('updateTags("r-001", ["foo","bar"]) reflects on subsequent getRunnerById', async () => {
    await firstValueFrom(service.updateTags('r-001', ['foo', 'bar']));
    const runner = await firstValueFrom(service.getRunnerById('r-001'));
    expect(runner.tags).toEqual(['foo', 'bar']);
  });
});
