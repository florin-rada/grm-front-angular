import { Injectable } from '@angular/core';

export type DatePreset = 'last7d' | 'last30d' | 'last90d';

@Injectable({ providedIn: 'root' })
export class DateAggregationService {
  getDateRange(preset: DatePreset): { from: Date; to: Date } {
    const to = new Date();
    const from = new Date();
    const days: Record<DatePreset, number> = {
      last7d: 7,
      last30d: 30,
      last90d: 90,
    };
    from.setDate(from.getDate() - days[preset]);
    return { from, to };
  }

  groupByDay<T>(items: T[], dateField: keyof T): Map<string, T[]> {
    return this.groupBy(items, (item) => {
      const raw = item[dateField];
      return new Date(raw as string).toISOString().slice(0, 10);
    });
  }

  groupByWeek<T>(items: T[], dateField: keyof T): Map<string, T[]> {
    return this.groupBy(items, (item) => {
      const date = new Date(item[dateField] as string);
      const startOfYear = new Date(date.getFullYear(), 0, 1);
      const week = Math.ceil(
        ((date.getTime() - startOfYear.getTime()) / 86400000 +
          startOfYear.getDay() +
          1) /
          7,
      );
      return `${date.getFullYear()}-W${String(week).padStart(2, '0')}`;
    });
  }

  groupByMonth<T>(items: T[], dateField: keyof T): Map<string, T[]> {
    return this.groupBy(items, (item) => {
      return new Date(item[dateField] as string).toISOString().slice(0, 7);
    });
  }

  private groupBy<T>(
    items: T[],
    keyFn: (item: T) => string,
  ): Map<string, T[]> {
    const map = new Map<string, T[]>();
    for (const item of items) {
      const key = keyFn(item);
      const group = map.get(key) ?? [];
      group.push(item);
      map.set(key, group);
    }
    return map;
  }
}
