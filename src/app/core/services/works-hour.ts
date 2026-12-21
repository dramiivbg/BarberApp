import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { CreateWorksHourRequest, PagedWorksHourResponse, UpdateWorksHourRequest, WorksHourResponse } from '../models/api.model';

@Service()
export class WorksHour {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5277/api/workshour';

  create(request: CreateWorksHourRequest): Observable<WorksHourResponse> {
    return this.http.post<WorksHourResponse>(this.apiUrl, request);
  }

  getAll(branchId?: number, pageNumber = 1, pageSize = 20): Observable<PagedWorksHourResponse> {
    let params = new HttpParams();
    if (branchId !== undefined) params = params.set('branchId', String(branchId));
    if (pageNumber !== undefined) params = params.set('pageNumber', String(pageNumber));
    if (pageSize !== undefined) params = params.set('pageSize', String(pageSize));
    return this.http.get<PagedWorksHourResponse>(this.apiUrl, { params });
  }

  getById(id: number): Observable<WorksHourResponse> {
    return this.http.get<WorksHourResponse>(`${this.apiUrl}/${encodeURIComponent(String(id))}`);
  }

  update(id: number, request: UpdateWorksHourRequest): Observable<WorksHourResponse> {
    return this.http.put<WorksHourResponse>(`${this.apiUrl}/${encodeURIComponent(String(id))}`, request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${encodeURIComponent(String(id))}`);
  }
}
