import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError, timeout } from 'rxjs';
import { AuthService } from '../auth/auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.token();
  const authorized = token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request;
  const send = (outgoing: typeof authorized) => next(outgoing).pipe(timeout({ first: 30_000 }));
  if (request.url.includes('/auth/login') || request.url.includes('/auth/refresh')) return send(authorized);
  return send(authorized).pipe(catchError((error: unknown) => {
    if (!(error instanceof HttpErrorResponse) || error.status !== 401 || !localStorage.getItem('refreshToken')) return throwError(() => error);
    return auth.refresh().pipe(switchMap(result => {
      return send(request.clone({ setHeaders: { Authorization: `Bearer ${result.accessToken}` } }));
    }), catchError(refreshError => {
      auth.clear(); void router.navigate(['/login']); return throwError(() => refreshError);
    }));
  }));
};
