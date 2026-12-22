import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, finalize, Observable, shareReplay, switchMap, throwError } from 'rxjs';
import { AuthResponse } from './models/api.model';

let refreshInProgress: Observable<AuthResponse> | null = null;

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const http = inject(HttpClient);
  const router = inject(Router);
  const accessToken = localStorage.getItem('barber_access_token');
  const isPublicAuthRequest =
    request.url.includes('/api/auth/login') ||
    request.url.includes('/api/auth/refresh');

  const authenticatedRequest = accessToken && !isPublicAuthRequest
    ? request.clone({ setHeaders: { Authorization: `Bearer ${accessToken}` } })
    : request;

  return next(authenticatedRequest).pipe(
    catchError((error: HttpErrorResponse) => {
      if (
        error.status !== 401 ||
        request.url.includes('/api/auth/refresh') ||
        request.url.includes('/api/auth/login')
      ) {
        return throwError(() => error);
      }

      const refreshToken = localStorage.getItem('barber_refresh_token');
      if (!refreshToken) {
        return throwError(() => error);
      }

      if (!refreshInProgress) {
        refreshInProgress = http
          .post<AuthResponse>('http://localhost:5277/api/auth/refresh', { refreshToken })
          .pipe(
            catchError((refreshError: HttpErrorResponse) => {
              clearSession();
              void router.navigate(['/login']);
              return throwError(() => refreshError);
            }),
            finalize(() => {
              refreshInProgress = null;
            }),
            shareReplay({ bufferSize: 1, refCount: false }),
          );
      }

      return refreshInProgress.pipe(
        switchMap((response) => {
          localStorage.setItem('barber_access_token', response.accessToken);
          localStorage.setItem('barber_refresh_token', response.refreshToken);
          return next(
            request.clone({
              setHeaders: { Authorization: `Bearer ${response.accessToken}` },
            }),
          );
        }),
      );
    }),
  );
};

function clearSession(): void {
  localStorage.removeItem('barber_access_token');
  localStorage.removeItem('barber_refresh_token');
  localStorage.removeItem('barber_selected_role');
  localStorage.removeItem('barber_owner_id');
  localStorage.removeItem('barber_selected_shop_id');
  localStorage.removeItem('barber_selected_branch_id');
  sessionStorage.removeItem('barber_session_type');
}
