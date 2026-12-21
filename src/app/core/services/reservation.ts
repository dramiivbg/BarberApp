import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { CreateReservationRequest, PagedReservationResponse, ReservationResponse, UpdateReservationRequest } from '../models/api.model';

@Service()
export class Reservation {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5277/api/reservation';

  create(request: CreateReservationRequest): Observable<ReservationResponse> {
    return this.http.post<ReservationResponse>(this.apiUrl, request);
  }

  getAll(branchId?: number, filterUserId?: string, pageNumber = 1, pageSize = 20): Observable<PagedReservationResponse> {
    let params = new HttpParams();
    if (branchId !== undefined) params = params.set('branchId', String(branchId));
    if (filterUserId !== undefined) params = params.set('filterUserId', String(filterUserId));
    if (pageNumber !== undefined) params = params.set('pageNumber', String(pageNumber));
    if (pageSize !== undefined) params = params.set('pageSize', String(pageSize));
    return this.http.get<PagedReservationResponse>(this.apiUrl, { params });
  }

  getById(id: number): Observable<ReservationResponse> {
    return this.http.get<ReservationResponse>(`${this.apiUrl}/${encodeURIComponent(String(id))}`);
  }

  update(id: number, request: UpdateReservationRequest): Observable<ReservationResponse> {
    return this.http.put<ReservationResponse>(`${this.apiUrl}/${encodeURIComponent(String(id))}`, request);
  }

  cancel(id: number): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${encodeURIComponent(String(id))}/cancel`, null);
  }

  confirm(id: number): Observable<ReservationResponse> {
    return this.http.post<ReservationResponse>(`${this.apiUrl}/${encodeURIComponent(String(id))}/confirm`, null);
  }

  complete(id: number): Observable<ReservationResponse> {
    return this.http.post<ReservationResponse>(`${this.apiUrl}/${encodeURIComponent(String(id))}/complete`, null);
  }
}
