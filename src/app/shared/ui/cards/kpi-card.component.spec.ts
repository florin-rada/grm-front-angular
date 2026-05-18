import { TestBed, ComponentFixture } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { KpiCardComponent } from './kpi-card.component';

describe('KpiCardComponent', () => {
  let fixture: ComponentFixture<KpiCardComponent>;
  let component: KpiCardComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [KpiCardComponent],
    });
    fixture = TestBed.createComponent(KpiCardComponent);
    component = fixture.componentInstance;
  });

  it('renders the title input in the template', () => {
    component.title = 'Total Runners';
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Total Runners');
  });

  it('renders the value input as text', () => {
    component.title = 'Active';
    component.value = 42;
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('42');
  });

  it('when loading=true, skeleton is shown instead of value', () => {
    component.title = 'Cost';
    component.value = 100;
    component.loading = true;
    fixture.detectChanges();
    const skeleton = fixture.nativeElement.querySelector('app-skeleton-block');
    expect(skeleton).not.toBeNull();
    // The value span should not be present when loading
    const valueSpan: HTMLElement | null = fixture.nativeElement.querySelector('.text-2xl');
    expect(valueSpan).toBeNull();
  });

  it('when delta.direction="up", ▲ is present in DOM', () => {
    component.title = 'Cost';
    component.value = 110;
    component.delta = { value: 10, percent: 10, direction: 'up' };
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('▲');
  });

  it('when delta.direction="down", ▼ is present in DOM', () => {
    component.title = 'Cost';
    component.value = 90;
    component.delta = { value: -10, percent: -10, direction: 'down' };
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('▼');
  });
});
