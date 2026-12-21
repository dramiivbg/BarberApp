import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { CreateAdminRequest, PagedResponseOfUserResponse, ResetPasswordRequest, SendPasswordResetRequest, SetUserStatusRequest, UpdateUserRequest, UserResponse } from '../models/api.model';

@Service()
export class Admin {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5277/api/admin';

  create(request: CreateAdminRequest): Observable<UserResponse> {
    return this.http.post<UserResponse>(this.apiUrl, request);
  }

  getAll(search?: string, pageNumber = 1, pageSize = 20): Observable<PagedResponseOfUserResponse> {
    let params = new HttpParams();
    if (search !== undefined) params = params.set('search', String(search));
    if (pageNumber !== undefined) params = params.set('pageNumber', String(pageNumber));
    if (pageSize !== undefined) params = params.set('pageSize', String(pageSize));
    return this.http.get<PagedResponseOfUserResponse>(this.apiUrl, { params });
  }

  getById(id: string): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.apiUrl}/${encodeURIComponent(String(id))}`);
  }

  update(id: string, request: UpdateUserRequest): Observable<UserResponse> {
    return this.http.put<UserResponse>(`${this.apiUrl}/${encodeURIComponent(String(id))}`, request);
  }

  setStatus(id: string, request: SetUserStatusRequest): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/${encodeURIComponent(String(id))}/status`, request);
  }

  requestPasswordReset(request: SendPasswordResetRequest): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/password-reset/request`, request);
  }

  resetPassword(request: ResetPasswordRequest): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/password-reset`, request);
  }
}
