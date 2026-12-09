import { Injectable } from '@angular/core';
import { Money } from '../../core/api/api.types';
import { Delta } from '../models/chart.model';

/** Money arithmetic in integer cents (ADR-0012). Currencies are never mixed. */
@Injectable({ providedIn: 'root' })
export class CostCalculationService {
  toCents(m: Money): number {
    const match = /^\s*(-?)(\d*)(?:\.(\d*))?\s*$/.exec(m.amount);
    if (!match) return NaN;
    const [, sign, whole, frac = ''] = match;
    const cents = Number(whole || '0') * 100 + Number((frac + '00').slice(0, 2));
    return sign ? -cents : cents;
  }

  private fromCents(currency: string, cents: number): Money {
    return { currency, amount: (cents / 100).toFixed(2) };
  }

  sumMoneys(lists: Money[][]): Money[] {
    const totals = new Map<string, number>();
    for (const list of lists) {
      for (const m of list) {
        totals.set(m.currency, (totals.get(m.currency) ?? 0) + this.toCents(m));
      }
    }
    return [...totals.entries()]
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([currency, cents]) => this.fromCents(currency, cents));
  }

  amountFor(ms: Money[], currency: string): number {
    const cents = ms
      .filter((m) => m.currency === currency)
      .reduce((s, m) => s + this.toCents(m), 0);
    return cents / 100;
  }

  currencies(...lists: Money[][]): string[] {
    const set = new Set<string>();
    for (const l of lists) for (const m of l) set.add(m.currency);
    return [...set].sort();
  }

  primaryCurrency(ms: Money[]): string | null {
    let best: Money | null = null;
    for (const m of ms) {
      if (best === null || this.toCents(m) > this.toCents(best)) best = m;
    }
    return best ? best.currency : null;
  }

  divide(m: Money, by: number): Money | null {
    if (!(by > 0)) return null;
    return this.fromCents(m.currency, Math.round(this.toCents(m) / by));
  }

  formatMoney(m: Money): string {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: m.currency }).format(
      this.toCents(m) / 100,
    );
  }

  formatMoneys(ms: Money[] | null | undefined): string {
    if (!ms || ms.length === 0) return '—';
    return ms.map((m) => this.formatMoney(m)).join(' · ');
  }

  calculateDelta(current: number, previous: number): Delta {
    if (previous === 0) {
      return { value: current, percent: 100, direction: current > 0 ? 'up' : 'flat' };
    }
    const value = current - previous;
    const percent = Math.round((value / previous) * 100);
    const direction = value > 0 ? 'up' : value < 0 ? 'down' : 'flat';
    return { value, percent, direction };
  }

  /** Kept for the legacy insights engine until Task 10 rewrites it. */
  detectAnomaly(series: number[], thresholdMultiplier = 1.5): boolean {
    if (series.length < 2) return false;
    const avg = series.reduce((a, b) => a + b, 0) / series.length;
    return series[series.length - 1] > avg * thresholdMultiplier;
  }
}
