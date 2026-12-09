import { NgClass, NgIf } from '@angular/common';
import {
  AfterViewChecked,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  Output,
  ViewChild,
} from '@angular/core';

@Component({
  selector: 'app-drawer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, NgClass],
  template: `
    <!-- Overlay -->
    <div
      *ngIf="open"
      class="fixed inset-0 z-40 bg-black/30 transition-opacity"
      (click)="closed.emit()"
    ></div>

    <!-- Panel -->
    <aside
      #panel
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      [attr.aria-hidden]="open ? null : 'true'"
      [attr.aria-label]="title"
      class="fixed right-0 top-0 h-full w-96 focus:outline-none bg-white shadow-2xl z-50 flex flex-col transition-transform duration-300"
      [ngClass]="open ? 'translate-x-0' : 'translate-x-full'"
    >
      <div class="flex items-center justify-between p-4 border-b border-gray-200">
        <h2 class="text-lg font-semibold text-gray-900">{{ title }}</h2>
        <button
          class="text-gray-400 hover:text-gray-600 transition-colors"
          aria-label="Close drawer"
          (click)="closed.emit()"
        >
          ✕
        </button>
      </div>
      <div class="flex-1 overflow-y-auto p-4">
        <ng-content></ng-content>
      </div>
    </aside>
  `,
})
export class DrawerComponent implements AfterViewChecked {
  @Input() title!: string;
  @Input() open = false;
  @Output() closed = new EventEmitter<void>();

  @ViewChild('panel') panel?: ElementRef<HTMLElement>;
  private focused = false;

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open) this.closed.emit();
  }

  ngAfterViewChecked(): void {
    if (this.open && this.panel && !this.focused) {
      this.focused = true;
      this.panel.nativeElement.focus();
    } else if (!this.open) {
      this.focused = false;
    }
  }
}
