import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, it, expect } from 'vitest';
import { TopOffendersTableComponent } from './top-offenders-table.component';

describe('TopOffendersTableComponent', () => {
  function render(tab: string, currency: string | null = 'EUR') {
    TestBed.configureTestingModule({ imports: [TopOffendersTableComponent], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(TopOffendersTableComponent);
    fixture.componentRef.setInput('tab', tab);
    fixture.componentRef.setInput('currency', currency);
    fixture.componentRef.setInput('offenders', {
      by_cost: { runners: { EUR: [{ id: 4, label: 'build-1', cost: { currency: 'EUR', amount: '7.50' }, job_count: 3 }] } },
      by_failure_rate: { runners: [{ id: 5, label: 'flaky', failure_rate: 0.1234, job_count: 20 }] },
    });
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows cost with a runner link', () => {
    const el = render('cost-runners');
    expect(el.textContent).toContain('€7.50');
    expect(el.querySelector('a')?.getAttribute('href')).toBe('/runners/4');
  });

  it('shows the failure rate as a percentage with one decimal', () => {
    const el = render('failing-runners', null);
    expect(el.textContent).toContain('12.3%');
  });
});
