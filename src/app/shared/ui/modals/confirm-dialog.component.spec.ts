import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { ConfirmDialogComponent } from './confirm-dialog.component';

describe('ConfirmDialogComponent', () => {
  it('emits confirmed once for a double click and never while busy', () => {
    const f = TestBed.createComponent(ConfirmDialogComponent);
    let n = 0;
    f.componentInstance.confirmed.subscribe(() => n++);
    f.componentInstance.onConfirm();
    f.componentInstance.onConfirm();
    expect(n).toBe(1);

    const g = TestBed.createComponent(ConfirmDialogComponent);
    let m = 0;
    g.componentInstance.confirmed.subscribe(() => m++);
    g.componentInstance.busy = true;
    g.componentInstance.onConfirm();
    expect(m).toBe(0);
  });
});
