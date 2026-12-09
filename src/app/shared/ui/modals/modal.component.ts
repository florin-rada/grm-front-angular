import { NgIf } from '@angular/common';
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
import { ButtonComponent } from '../buttons/button.component';

@Component({
  selector: 'app-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, ButtonComponent],
  template: `
    <div
      *ngIf="open"
      class="fixed inset-0 z-50 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      [attr.aria-labelledby]="'modal-title-' + uid"
    >
      <!-- Backdrop -->
      <div
        class="fixed inset-0 bg-black/40 transition-opacity"
        (click)="closed.emit()"
      ></div>

      <!-- Panel -->
      <div
        #panel
        tabindex="-1"
        class="relative bg-white rounded-xl shadow-xl max-w-lg w-full mx-auto mt-24 p-6 focus:outline-none"
      >
        <h2
          [id]="'modal-title-' + uid"
          class="text-lg font-semibold text-gray-900 mb-4"
        >
          {{ title }}
        </h2>
        <ng-content></ng-content>
        <div class="mt-4 flex justify-end gap-2">
          <ng-content select="[modal-footer]"></ng-content>
        </div>
      </div>
    </div>
  `,
})
export class ModalComponent implements AfterViewChecked {
  @Input() title!: string;
  @Input() open = false;
  @Output() closed = new EventEmitter<void>();

  readonly uid = Math.random().toString(36).slice(2);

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
