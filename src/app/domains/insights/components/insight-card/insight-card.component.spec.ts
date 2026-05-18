import { TestBed, ComponentFixture } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { InsightCardComponent } from './insight-card.component';
import { Insight } from '../../models/insight.model';

const mockInsight: Insight = {
  id: 'insight-001',
  type: 'optimization',
  title: 'Idle runner detected',
  description: 'Runner has been idle for over 24 hours.',
  severity: 'medium',
  actionable: true,
  suggestedAction: 'Pause the runner',
  createdAt: new Date().toISOString(),
};

describe('InsightCardComponent', () => {
  let fixture: ComponentFixture<InsightCardComponent>;
  let component: InsightCardComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [InsightCardComponent],
    });
    fixture = TestBed.createComponent(InsightCardComponent);
    component = fixture.componentInstance;
    component.insight = { ...mockInsight };
  });

  it('renders insight.title and insight.description', () => {
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain(mockInsight.title);
    expect(el.textContent).toContain(mockInsight.description);
  });

  it('"Take Action" button only present when insight.actionable === true', () => {
    component.insight = { ...mockInsight, actionable: true, suggestedAction: 'Pause the runner' };
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Take Action');
  });

  it('"Take Action" button absent when insight.actionable === false', () => {
    component.insight = { ...mockInsight, actionable: false };
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).not.toContain('Take Action');
  });

  it('clicking dismiss button emits dismissed with insight.id', () => {
    fixture.detectChanges();
    let emittedId: string | undefined;
    component.dismissed.subscribe((id: string) => { emittedId = id; });

    const dismissBtn: HTMLButtonElement = fixture.nativeElement.querySelector('button[aria-label="Dismiss insight"]');
    expect(dismissBtn).not.toBeNull();
    dismissBtn.click();

    expect(emittedId).toBe(mockInsight.id);
  });

  it('clicking "Take Action" emits actionTaken with insight.id', () => {
    component.insight = { ...mockInsight, actionable: true, suggestedAction: 'Pause the runner' };
    fixture.detectChanges();
    let emittedId: string | undefined;
    component.actionTaken.subscribe((id: string) => { emittedId = id; });

    const el: HTMLElement = fixture.nativeElement;
    // Find the app-button that contains "Take Action" text — click its host element
    const appButton = Array.from(el.querySelectorAll('app-button')).find(
      (btn) => btn.textContent?.includes('Take Action'),
    ) as HTMLElement | undefined;
    expect(appButton).not.toBeUndefined();
    appButton!.click();

    expect(emittedId).toBe(mockInsight.id);
  });
});
