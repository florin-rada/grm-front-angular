import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { RunnerEditFormComponent } from './runner-edit-form.component';

describe('RunnerEditFormComponent', () => {
  function setup() {
    TestBed.configureTestingModule({ imports: [RunnerEditFormComponent] });
    const f = TestBed.createComponent(RunnerEditFormComponent);
    f.componentRef.setInput('runner', { id: 1, description: 'a', tags: [], paused: false });
    f.detectChanges();
    return f;
  }

  it('keeps unsaved edits when the same runner is refreshed', () => {
    const f = setup();
    f.componentInstance.form.controls.description.setValue('edited');
    f.componentRef.setInput('runner', { id: 1, description: 'a', tags: [], paused: true });
    f.detectChanges();
    expect(f.componentInstance.form.controls.description.value).toBe('edited');
  });

  it('resets when a different runner is shown', () => {
    const f = setup();
    f.componentInstance.form.controls.description.setValue('edited');
    f.componentRef.setInput('runner', { id: 2, description: 'b', tags: [] });
    f.detectChanges();
    expect(f.componentInstance.form.controls.description.value).toBe('b');
  });
});
