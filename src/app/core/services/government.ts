import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { CreateGovernmentRequest, GovernmentResponse, PagedGovernmentResponse, UpdateGovernmentRequest } from '../models/api.model';

@Service()
export class Government {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5277/api/government';

  create(request: CreateGovernmentRequest): Observable<GovernmentResponse> {
    return this.http.post<GovernmentResponse>(this.apiUrl, request);
  }

  getAll(adminId: string, pageNumber = 1, pageSize = 20): Observable<PagedGovernmentResponse> {
    let params = new HttpParams();
    if (pageNumber !== undefined) params = params.set('pageNumber', String(pageNumber));
    if (pageSize !== undefined) params = params.set('pageSize', String(pageSize));
    return this.http.get<PagedGovernmentResponse>(`${this.apiUrl}/admin/${encodeURIComponent(String(adminId))}`, { params });
  }

  getById(id: number): Observable<GovernmentResponse> {
    return this.http.get<GovernmentResponse>(`${this.apiUrl}/${encodeURIComponent(String(id))}`);
  }

  update(id: number, request: UpdateGovernmentRequest): Observable<GovernmentResponse> {
    return this.http.put<GovernmentResponse>(`${this.apiUrl}/${encodeURIComponent(String(id))}`, request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${encodeURIComponent(String(id))}`);
  }
}
