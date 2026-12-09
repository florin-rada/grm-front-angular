import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'runnerStatus', standalone: true, pure: true })
export class RunnerStatusPipe implements PipeTransform {
  private readonly labels: Record<string, string> = {
    active: 'Active',
    idle: 'Idle',
    offline: 'Offline',
    paused: 'Paused',
    success: 'Success',
    failed: 'Failed',
    running: 'Running',
    warning: 'Warning',
  };

  transform(value: string | null | undefined): string {
    if (!value) return '';
    if (this.labels[value]) return this.labels[value];
    const text = value.replace(/_/g, ' ');
    return text.charAt(0).toUpperCase() + text.slice(1);
  }
}
