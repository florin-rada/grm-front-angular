import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { DrawerComponent } from './drawer.component';

describe('DrawerComponent', () => {
  it('is inert while closed so its close button cannot be focused', () => {
    const f = TestBed.createComponent(DrawerComponent);
    f.componentRef.setInput('title', 'T');
    f.componentRef.setInput('open', false);
    f.detectChanges();
    const panel = (f.nativeElement as HTMLElement).querySelector('aside')!;
    expect(panel.hasAttribute('inert')).toBe(true);
    f.componentRef.setInput('open', true);
    f.detectChanges();
    expect(panel.hasAttribute('inert')).toBe(false);
  });
});
