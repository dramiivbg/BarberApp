import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { BarberShopResponse, CreateBarberShopRequest, PagedBarberShopResponse, UpdateBarberShopRequest } from '../models/api.model';

@Service()
export class BarberShop {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5277/api/barbershop';

  create(request: CreateBarberShopRequest): Observable<BarberShopResponse> {
    return this.http.post<BarberShopResponse>(this.apiUrl, request);
  }

  getAll(search?: string, pageNumber = 1, pageSize = 20): Observable<PagedBarberShopResponse> {
    let params = new HttpParams();
    if (search !== undefined) params = params.set('search', String(search));
    if (pageNumber !== undefined) params = params.set('pageNumber', String(pageNumber));
    if (pageSize !== undefined) params = params.set('pageSize', String(pageSize));
    return this.http.get<PagedBarberShopResponse>(this.apiUrl, { params });
  }

  getById(id: number): Observable<BarberShopResponse> {
    return this.http.get<BarberShopResponse>(`${this.apiUrl}/${encodeURIComponent(String(id))}`);
  }

  update(id: number, request: UpdateBarberShopRequest): Observable<BarberShopResponse> {
    return this.http.put<BarberShopResponse>(`${this.apiUrl}/${encodeURIComponent(String(id))}`, request);
  }
}
