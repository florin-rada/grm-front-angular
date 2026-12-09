import { NgFor } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  Output,
  QueryList,
  ViewChildren,
} from '@angular/core';

export interface TabItem {
  key: string;
  label: string;
}

@Component({
  selector: 'app-tabs',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgFor],
  template: `
    <div role="tablist" class="flex gap-1 border-b border-gray-200">
      <button
        *ngFor="let t of tabs; let i = index; trackBy: trackTab"
        #tabBtn
        type="button"
        role="tab"
        class="px-4 py-2 text-sm font-medium -mb-px border-b-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        [class.border-blue-600]="t.key === active"
        [class.text-blue-700]="t.key === active"
        [class.border-transparent]="t.key !== active"
        [class.text-gray-600]="t.key !== active"
        [attr.aria-selected]="t.key === active"
        [attr.tabindex]="t.key === active ? 0 : -1"
        (click)="activeChange.emit(t.key)"
        (keydown.arrowright)="move(i, 1, $event)"
        (keydown.arrowleft)="move(i, -1, $event)"
      >
        {{ t.label }}
      </button>
    </div>
  `,
})
export class TabsComponent {
  @Input() tabs: TabItem[] = [];
  @Input() active = '';
  @Output() activeChange = new EventEmitter<string>();

  @ViewChildren('tabBtn') buttons?: QueryList<ElementRef<HTMLButtonElement>>;

  trackTab = (_: number, t: TabItem) => t.key;

  move(index: number, delta: number, event: Event): void {
    event.preventDefault();
    const n = this.tabs.length;
    if (n === 0) return;
    const next = (index + delta + n) % n;
    this.activeChange.emit(this.tabs[next].key);
    this.buttons?.get(next)?.nativeElement.focus();
  }
}
