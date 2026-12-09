import { Pipe, PipeTransform } from '@angular/core';
import { Money } from '../../core/api/api.types';
import { CostCalculationService } from '../services/cost-calculation.service';

@Pipe({ name: 'money', standalone: true, pure: true })
export class MoneyPipe implements PipeTransform {
  private readonly calc = new CostCalculationService();

  transform(v: Money | Money[] | null | undefined): string {
    if (!v) return '—';
    return this.calc.formatMoneys(Array.isArray(v) ? v : [v]);
  }
}
