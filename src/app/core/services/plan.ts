import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedPlanResponse, PlanResponse } from '../models/api.model';

@Service()
export class Plan {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5277/api/plan';

  getAll(search?: string, pageNumber = 1, pageSize = 20): Observable<PagedPlanResponse> {
    let params = new HttpParams();
    if (search !== undefined) params = params.set('search', String(search));
    if (pageNumber !== undefined) params = params.set('pageNumber', String(pageNumber));
    if (pageSize !== undefined) params = params.set('pageSize', String(pageSize));
    return this.http.get<PagedPlanResponse>(this.apiUrl, { params });
  }

  getById(id: number): Observable<PlanResponse> {
    return this.http.get<PlanResponse>(`${this.apiUrl}/${encodeURIComponent(String(id))}`);
  }
}
