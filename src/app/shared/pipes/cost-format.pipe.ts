import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'costFormat', standalone: true, pure: true })
export class CostFormatPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    if (value == null) return '—';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value);
  }
}
