import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { Bucket } from '../../../core/api/api.types';
import { TimePreset } from '../../models/report-filter.model';

@Component({
  selector: 'app-time-window-filter',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-wrap items-end gap-3">
      <div class="flex gap-1" role="group" aria-label="Time window presets">
        @for (p of presets; track p) {
          <button
            type="button"
            class="px-2 py-1 text-sm rounded border border-gray-300 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            (click)="preset.emit(p)"
          >
            {{ p }}
          </button>
        }
      </div>

      <label class="flex flex-col text-xs text-gray-600">
        From
        <input
          type="date"
          class="border border-gray-300 rounded px-2 py-1 text-sm text-gray-900"
          [value]="dateValue(from)"
          (change)="onFrom($any($event.target).value)"
        />
      </label>

      <label class="flex flex-col text-xs text-gray-600">
        To
        <input
          type="date"
          class="border border-gray-300 rounded px-2 py-1 text-sm text-gray-900"
          [value]="dateValue(to)"
          (change)="onTo($any($event.target).value)"
        />
      </label>

      @if (showBucket) {
        <label class="flex flex-col text-xs text-gray-600">
          Bucket
          <select
            class="border border-gray-300 rounded px-2 py-1 text-sm text-gray-900"
            (change)="bucketChange.emit($any($event.target).value)"
          >
            @for (b of buckets; track b) {
              <option [value]="b" [selected]="b === bucket">{{ b }}</option>
            }
          </select>
        </label>
      }
    </div>
    @if (error) {
      <p role="alert" class="mt-2 text-sm text-red-600">{{ error }}</p>
    }
  `,
})
export class TimeWindowFilterComponent {
  @Input() from!: Date;
  @Input() to!: Date;
  @Input() bucket: Bucket = 'day';
  @Input() showBucket = true;
  @Input() error: string | null = null;

  @Output() preset = new EventEmitter<TimePreset>();
  @Output() rangeChange = new EventEmitter<{ from: Date; to: Date }>();
  @Output() bucketChange = new EventEmitter<Bucket>();

  readonly presets: TimePreset[] = ['24h', '7d', '30d', '90d'];
  readonly buckets: Bucket[] = ['hour', 'day', 'week', 'month'];

  dateValue(d: Date | null | undefined): string {
    return d ? d.toISOString().slice(0, 10) : '';
  }

  onFrom(value: string): void {
    if (!value) return;
    this.rangeChange.emit({ from: new Date(`${value}T00:00:00Z`), to: this.to });
  }

  onTo(value: string): void {
    if (!value) return;
    // end of the chosen day
    this.rangeChange.emit({ from: this.from, to: new Date(`${value}T23:59:59Z`) });
  }
}
