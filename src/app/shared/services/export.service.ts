import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ExportService {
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

    this.downloadBlob(csv, `${filename}.csv`, 'text/csv');
  }

  exportToJson(data: unknown, filename: string): void {
    const json = JSON.stringify(data, null, 2);
    this.downloadBlob(json, `${filename}.json`, 'application/json');
  }

  private downloadBlob(content: string, filename: string, mimeType: string): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}
