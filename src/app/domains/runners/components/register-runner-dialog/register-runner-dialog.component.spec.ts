import { TestBed } from '@angular/core/testing';
import { describe, it, expect, vi } from 'vitest';
import { provideRouter } from '@angular/router';
import { RegisterRunnerDialogComponent } from './register-runner-dialog.component';
import { asyncSuccess } from '../../../../shared/models/loading-state.model';

function setup() {
  TestBed.configureTestingModule({ imports: [RegisterRunnerDialogComponent], providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(RegisterRunnerDialogComponent);
  fixture.componentRef.setInput('open', true);
  fixture.componentRef.setInput('candidates', asyncSuccess([{ id: 5, description: 'fresh', registered_runner_id: null }]));
  fixture.detectChanges();
  return fixture;
}
const addButton = (el: HTMLElement) =>
  Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('Add runner'));

describe('RegisterRunnerDialogComponent', () => {
  it('forgets the selection when closed and reopened', () => {
    const f = setup();
    const submitted = vi.fn();
    f.componentInstance.submitted.subscribe(submitted);
    (f.nativeElement as HTMLElement).querySelector<HTMLInputElement>('input[type=radio]')!.click();
    f.detectChanges();
    expect(addButton(f.nativeElement)?.disabled).toBe(false);

    f.componentRef.setInput('open', false);
    f.detectChanges();
    f.componentRef.setInput('candidates', asyncSuccess([{ id: 5, description: 'fresh', registered_runner_id: 9 }]));
    f.componentRef.setInput('open', true);
    f.detectChanges();

    expect(f.componentInstance.selectedId).toBeNull();
    expect(addButton(f.nativeElement)?.disabled).toBe(true);
    f.componentInstance.submit();
    expect(submitted).not.toHaveBeenCalled();
  });

  it('never submits a registered candidate', () => {
    const f = setup();
    const submitted = vi.fn();
    f.componentInstance.submitted.subscribe(submitted);
    f.componentInstance.selectedId = 5;
    f.componentRef.setInput('candidates', asyncSuccess([{ id: 5, registered_runner_id: 9 }]));
    f.detectChanges();
    f.componentInstance.submit();
    expect(submitted).not.toHaveBeenCalled();
  });
});
