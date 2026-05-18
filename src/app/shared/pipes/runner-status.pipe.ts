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
    return this.labels[value] ?? value.charAt(0).toUpperCase() + value.slice(1);
  }
}
