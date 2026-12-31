import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { map } from 'rxjs';

// The hosted server runs on UTC but sends times without a zone, so the browser
// would read them as local time. Adding "Z" makes it convert them correctly.
const NO_ZONE = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?$/;

export function asUtc(value: any): any {
  if (typeof value === 'string') return NO_ZONE.test(value) ? value + 'Z' : value;
  if (Array.isArray(value)) return value.map(asUtc);
  if (value?.constructor === Object) {
    return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, asUtc(v)]));
  }
  return value;
}

// A server on your own computer already uses local time, so it is left alone.
export const utcInterceptor: HttpInterceptorFn = (req, next) =>
  location.hostname === 'localhost' ? next(req)
    : next(req).pipe(map(e => e instanceof HttpResponse ? e.clone({ body: asUtc(e.body) }) : e));
