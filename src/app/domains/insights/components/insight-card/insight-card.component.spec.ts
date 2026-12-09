import { TestBed, ComponentFixture } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { provideRouter } from '@angular/router';
import { InsightCardComponent } from './insight-card.component';
import { InsightView } from '../../models/insight-view.model';

const open: InsightView = {
  insight: {
    id: 5,
    runner_id: 3,
    type: 'high_failure_rate',
    severity: 'critical',
    detected_at: new Date().toISOString(),
    resolved_at: null,
    resolution: null,
  },
  view: {
    title: 'High failure rate',
    why: '42.5% of finished jobs failed (17/40).',
    action: 'Review the recent failed jobs on this runner.',
    severityRank: 0,
  },
};

describe('InsightCardComponent', () => {
  let fixture: ComponentFixture<InsightCardComponent>;
  let el: HTMLElement;

  const render = (item: InsightView, canResolve = false) => {
    fixture.componentRef.setInput('item', item);
    fixture.componentRef.setInput('canResolve', canResolve);
    fixture.detectChanges();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [InsightCardComponent], providers: [provideRouter([])] });
    fixture = TestBed.createComponent(InsightCardComponent);
    el = fixture.nativeElement;
  });

  it('renders title, severity badge, why, action and runner link', () => {
    render(open);
    expect(el.textContent).toContain('High failure rate');
    expect(el.querySelector('app-status-badge')?.textContent?.toLowerCase()).toContain('critical');
    expect(el.textContent).toContain('42.5% of finished jobs failed (17/40).');
    expect(el.textContent).toContain('Review the recent failed jobs on this runner.');
    expect(el.querySelector('a')?.getAttribute('href')).toBe('/runners/3');
  });

  it('shows Resolve only when canResolve, and emits the insight id', () => {
    render(open, false);
    expect(el.querySelector('button')).toBeNull();

    render(open, true);
    const ids: number[] = [];
    fixture.componentInstance.resolve.subscribe((id) => ids.push(id));
    const btn = el.querySelector('button') as HTMLButtonElement;
    expect(btn.textContent).toContain('Resolve');
    btn.click();
    expect(ids).toEqual([5]);
  });

  it('shows resolution and no button for a resolved insight', () => {
    render(
      { ...open, insight: { ...open.insight, resolved_at: '2026-12-09T10:00:00Z', resolution: 'manual' } },
      true,
    );
    expect(el.textContent).toContain('Resolved (manual)');
    expect(el.querySelector('button')).toBeNull();
  });
});
