import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiClientService, QueryParams } from '../../core/services/api-client.service';

@Injectable({ providedIn: 'root' })
export class ExportService {
  private readonly api = inject(ApiClientService);

  /** Server-side export: fetches the file and saves it through an object URL. */
  download(path: string, params: QueryParams, fallbackName: string): Observable<void> {
    return this.api.getBlob(path, params).pipe(
      map(({ blob, filename }) => {
        this.save(blob, filename ?? fallbackName);
      }),
    );
  }

  exportToCsv(data: Record<string, unknown>[], filename: string): void {
    if (!data.length) return;

    const headers = Object.keys(data[0]);
    const rows = data.map((row) =>
      headers
        .map((h) => {
          const val = row[h];
          const str = val == null ? '' : String(val);
          return `"${str.replace(/"/g, '""')}"`;
        })
        .join(','),
    );
    const csv = [headers.join(','), ...rows].join('\n');
    this.save(new Blob([csv], { type: 'text/csv' }), `${filename}.csv`);
  }

  private save(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}
