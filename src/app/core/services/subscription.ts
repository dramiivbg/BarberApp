import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { CreateSubscriptionRequest, PagedSubscriptionResponse, SetSubscriptionStatusRequest, SubscriptionResponse, UpdateSubscriptionRequest } from '../models/api.model';

@Service()
export class Subscription {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5277/api/subscription';

  create(request: CreateSubscriptionRequest): Observable<SubscriptionResponse> {
    return this.http.post<SubscriptionResponse>(this.apiUrl, request);
  }

  getAll(barberShopId?: number, pageNumber = 1, pageSize = 20): Observable<PagedSubscriptionResponse> {
    let params = new HttpParams();
    if (barberShopId !== undefined) params = params.set('barberShopId', String(barberShopId));
    if (pageNumber !== undefined) params = params.set('pageNumber', String(pageNumber));
    if (pageSize !== undefined) params = params.set('pageSize', String(pageSize));
    return this.http.get<PagedSubscriptionResponse>(this.apiUrl, { params });
  }

  getById(id: number): Observable<SubscriptionResponse> {
    return this.http.get<SubscriptionResponse>(`${this.apiUrl}/${encodeURIComponent(String(id))}`);
  }

  update(id: number, request: UpdateSubscriptionRequest): Observable<SubscriptionResponse> {
    return this.http.put<SubscriptionResponse>(`${this.apiUrl}/${encodeURIComponent(String(id))}`, request);
  }

  setStatus(id: number, request: SetSubscriptionStatusRequest): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/${encodeURIComponent(String(id))}/status`, request);
  }
}
