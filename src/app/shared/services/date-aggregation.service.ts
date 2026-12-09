import { Injectable } from '@angular/core';
import { Bucket } from '../../core/api/api.types';

@Injectable({ providedIn: 'root' })
export class DateAggregationService {
  /** Labels a bucket start timestamp, always in UTC. */
  bucketLabel(bucketStartIso: string, bucket: Bucket): string {
    const iso = new Date(bucketStartIso).toISOString();
    switch (bucket) {
      case 'hour':
        return `${iso.slice(0, 10)} ${iso.slice(11, 16)}`;
      case 'day':
        return iso.slice(0, 10);
      case 'week':
        return `Week of ${iso.slice(0, 10)}`;
      case 'month':
        return iso.slice(0, 7);
    }
  }
}
