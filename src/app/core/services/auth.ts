import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthResponse, ConfirmEmailRequest, EmailConfirmationResponse, LoginRequest, RefreshRequest, RegisterRequest } from '../models/api.model';

@Service()
export class Auth {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5277/api/auth';

  register(request: RegisterRequest): Observable<EmailConfirmationResponse> {
    return this.http.post<EmailConfirmationResponse>(`${this.apiUrl}/register`, request);
  }

  confirmEmail(request: ConfirmEmailRequest): Observable<EmailConfirmationResponse> {
    return this.http.post<EmailConfirmationResponse>(`${this.apiUrl}/confirm-email`, request);
  }

  confirmEmailRequest(userId?: string, token?: string): Observable<EmailConfirmationResponse> {
    let params = new HttpParams();
    if (userId !== undefined) params = params.set('userId', String(userId));
    if (token !== undefined) params = params.set('token', String(token));
    return this.http.get<EmailConfirmationResponse>(`${this.apiUrl}/confirm-email`, { params });
  }

  resendConfirmation(email?: string): Observable<EmailConfirmationResponse> {
    let params = new HttpParams();
    if (email !== undefined) params = params.set('email', String(email));
    return this.http.post<EmailConfirmationResponse>(`${this.apiUrl}/resend-confirmation`, null, { params });
  }

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, request);
  }

  refresh(request: RefreshRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/refresh`, request);
  }
}
