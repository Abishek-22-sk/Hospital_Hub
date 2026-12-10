import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.token();
  const authorized = token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request;
  if (request.url.includes('/auth/login') || request.url.includes('/auth/refresh')) return next(authorized);
  return next(authorized).pipe(catchError((error: unknown) => {
    if (!(error instanceof HttpErrorResponse) || error.status !== 401 || !localStorage.getItem('refreshToken')) return throwError(() => error);
    return auth.refresh().pipe(switchMap(result => {
      return next(request.clone({ setHeaders: { Authorization: `Bearer ${result.accessToken}` } }));
    }), catchError(refreshError => {
      auth.clear(); void router.navigate(['/login']); return throwError(() => refreshError);
    }));
  }));
};
