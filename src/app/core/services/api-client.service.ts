import { HttpClient, HttpContext, HttpParams, HttpResponse } from '@angular/common/http';
import { Inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Page } from '../api/api.types';
import { APP_CONFIG, AppConfig } from '../tokens/app-config.token';

export type QueryValue =
  | string
  | number
  | boolean
  | Date
  | null
  | undefined
  | readonly (string | number)[];
export type QueryParams = Record<string, QueryValue>;

interface DataEnvelope<T> {
  data: T;
}
interface ListEnvelope<T> {
  data: T[];
  meta: { page: number; per_page: number; total: number };
}

/**
 * Centralised HTTP wrapper.
 * RULE: Components must NEVER inject HttpClient directly.
 */
@Injectable({ providedIn: 'root' })
export class ApiClientService {
  constructor(
    private readonly http: HttpClient,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  url(path: string, params?: QueryParams): string {
    const query = this.toHttpParams(params).toString();
    return `${this.config.apiBaseUrl}${path}${query ? `?${query}` : ''}`;
  }

  get<T>(path: string, params?: QueryParams, ctx?: HttpContext): Observable<T> {
    return this.http
      .get<DataEnvelope<T>>(this.base(path), { params: this.toHttpParams(params), context: ctx })
      .pipe(map((body) => body.data));
  }

  getPage<T>(path: string, params?: QueryParams): Observable<Page<T>> {
    return this.http
      .get<ListEnvelope<T>>(this.base(path), { params: this.toHttpParams(params) })
      .pipe(
        map((body) => ({
          items: body.data,
          page: body.meta.page,
          per_page: body.meta.per_page,
          total: body.meta.total,
        })),
      );
  }

  post<T = void>(path: string, body?: unknown, ctx?: HttpContext): Observable<T> {
    return this.http
      .post<DataEnvelope<T> | null>(this.base(path), body ?? null, { context: ctx })
      .pipe(map((res) => res?.data as T));
  }

  put<T = void>(path: string, body?: unknown, ctx?: HttpContext): Observable<T> {
    return this.http
      .put<DataEnvelope<T> | null>(this.base(path), body ?? null, { context: ctx })
      .pipe(map((res) => res?.data as T));
  }

  delete<T = void>(path: string): Observable<T> {
    return this.http
      .delete<DataEnvelope<T> | null>(this.base(path))
      .pipe(map((res) => res?.data as T));
  }

  getBlob(
    path: string,
    params?: QueryParams,
  ): Observable<{ blob: Blob; filename: string | null }> {
    return this.http
      .get(this.base(path), {
        params: this.toHttpParams(params),
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((res: HttpResponse<Blob>) => ({
          blob: res.body as Blob,
          filename: parseFilename(res.headers.get('Content-Disposition')),
        })),
      );
  }

  private base(path: string): string {
    return `${this.config.apiBaseUrl}${path}`;
  }

  private toHttpParams(params?: QueryParams): HttpParams {
    let out = new HttpParams();
    if (!params) return out;
    for (const [key, value] of Object.entries(params)) {
      if (value === null || value === undefined || value === '') continue;
      if (Array.isArray(value)) {
        for (const v of value as readonly (string | number)[]) out = out.append(key, String(v));
      } else if (value instanceof Date) {
        out = out.append(key, value.toISOString());
      } else {
        out = out.append(key, String(value));
      }
    }
    return out;
  }
}

function parseFilename(header: string | null): string | null {
  if (!header) return null;
  const star = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (star) {
    try {
      return decodeURIComponent(star[1]);
    } catch {
      /* fall through */
    }
  }
  const m = /filename="?([^";]+)"?/i.exec(header);
  return m ? m[1] : null;
}
