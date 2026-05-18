import { Injectable } from '@angular/core';
import { Delta } from '../models/chart.model';

@Injectable({ providedIn: 'root' })
export class CostCalculationService {
  calculateJobCost(durationSeconds: number, ratePerHour: number): number {
    return (durationSeconds / 3600) * ratePerHour;
  }

  calculateRunnerCost(
    jobs: Array<{ durationSeconds: number; ratePerHour: number }>,
  ): number {
    return jobs.reduce(
      (sum, j) => sum + this.calculateJobCost(j.durationSeconds, j.ratePerHour),
      0,
    );
  }

  calculateDelta(current: number, previous: number): Delta {
    if (previous === 0) {
      return {
        value: current,
        percent: 100,
        direction: current > 0 ? 'up' : 'flat',
      };
    }
    const value = current - previous;
    const percent = Math.round((value / previous) * 100);
    const direction = value > 0 ? 'up' : value < 0 ? 'down' : 'flat';
    return { value, percent, direction };
  }

  detectAnomaly(series: number[], thresholdMultiplier = 1.5): boolean {
    if (series.length < 2) return false;
    const avg = series.reduce((a, b) => a + b, 0) / series.length;
    const last = series[series.length - 1];
    return last > avg * thresholdMultiplier;
  }
}
