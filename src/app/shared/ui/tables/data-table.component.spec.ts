import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { DataTableComponent, TableColumn } from './data-table.component';
import { TableCellDirective } from './table-cell.directive';

interface Row {
  id: number;
  name: string;
  status: string;
}

@Component({
  standalone: true,
  imports: [DataTableComponent, TableCellDirective],
  template: `
    <app-data-table
      [columns]="columns"
      [data]="rows"
      [rowClickable]="clickable"
      caption="Runners"
      (rowClick)="clicked = $event"
    >
      <ng-template appTableCell="status" let-row><b class="st">{{ row.status }}!</b><button class="inner" type="button">go</button></ng-template>
    </app-data-table>
  `,
})
class HostComponent {
  clickable = true;
  clicked: unknown = null;
  rows: Row[] = [{ id: 1, name: 'alpha', status: 'online' }];
  columns: TableColumn<Row>[] = [
    { field: 'name', header: 'Name', cell: (r) => r.name.toUpperCase() },
    { field: 'status', header: 'Status' },
  ];
}

describe('DataTableComponent', () => {
  function setup() {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('renders cell(row) output', () => {
    expect((setup().nativeElement as HTMLElement).textContent).toContain('ALPHA');
  });

  it('renders projected cell template', () => {
    const el = setup().nativeElement as HTMLElement;
    expect(el.querySelector('.st')?.textContent).toBe('online!');
  });

  it('has column-scoped headers and a caption', () => {
    const el = setup().nativeElement as HTMLElement;
    expect(el.querySelector('th')?.getAttribute('scope')).toBe('col');
    expect(el.querySelector('caption')?.textContent).toContain('Runners');
  });

  it('Enter on a row emits rowClick', () => {
    const fixture = setup();
    const row = (fixture.nativeElement as HTMLElement).querySelector('tbody tr[tabindex="0"]') as HTMLElement;
    row.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect((fixture.componentInstance.clicked as Row).id).toBe(1);
  });

  it('Enter on a button inside a cell does not emit rowClick', () => {
    const fixture = setup();
    const btn = (fixture.nativeElement as HTMLElement).querySelector('button.inner') as HTMLElement;
    btn.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(fixture.componentInstance.clicked).toBeNull();
  });

  it('rowClickable=false removes tabindex', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.clickable = false;
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('tbody tr[tabindex]')).toBeNull();
  });
});
