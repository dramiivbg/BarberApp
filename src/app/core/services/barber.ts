import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { BarberResponse, CreateBarberRequest, PagedBarberResponse, UpdateBarberRequest } from '../models/api.model';

@Service()
export class Barber {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5277/api/barber';

  create(request: CreateBarberRequest): Observable<BarberResponse> {
    return this.http.post<BarberResponse>(this.apiUrl, request);
  }

  getAll(branchId?: number, search?: string, pageNumber = 1, pageSize = 20): Observable<PagedBarberResponse> {
    let params = new HttpParams();
    if (branchId !== undefined) params = params.set('branchId', String(branchId));
    if (search !== undefined) params = params.set('search', String(search));
    if (pageNumber !== undefined) params = params.set('pageNumber', String(pageNumber));
    if (pageSize !== undefined) params = params.set('pageSize', String(pageSize));
    return this.http.get<PagedBarberResponse>(this.apiUrl, { params });
  }

  getById(id: number): Observable<BarberResponse> {
    return this.http.get<BarberResponse>(`${this.apiUrl}/${encodeURIComponent(String(id))}`);
  }

  update(id: number, request: UpdateBarberRequest): Observable<BarberResponse> {
    return this.http.put<BarberResponse>(`${this.apiUrl}/${encodeURIComponent(String(id))}`, request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${encodeURIComponent(String(id))}`);
  }
}
