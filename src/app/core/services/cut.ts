import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { CreateCutRequest, CutResponse, PagedCutResponse, UpdateCutRequest } from '../models/api.model';

@Service()
export class Cut {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5277/api/cut';

  create(request: CreateCutRequest): Observable<CutResponse> {
    return this.http.post<CutResponse>(this.apiUrl, request);
  }

  getAll(branchId: number, search?: string, pageNumber = 1, pageSize = 20): Observable<PagedCutResponse> {
    let params = new HttpParams();
    if (search !== undefined) params = params.set('search', String(search));
    if (pageNumber !== undefined) params = params.set('pageNumber', String(pageNumber));
    if (pageSize !== undefined) params = params.set('pageSize', String(pageSize));
    return this.http.get<PagedCutResponse>(`${this.apiUrl}/branch/${encodeURIComponent(String(branchId))}`, { params });
  }

  getById(id: number): Observable<CutResponse> {
    return this.http.get<CutResponse>(`${this.apiUrl}/${encodeURIComponent(String(id))}`);
  }

  update(id: number, request: UpdateCutRequest): Observable<CutResponse> {
    return this.http.put<CutResponse>(`${this.apiUrl}/${encodeURIComponent(String(id))}`, request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${encodeURIComponent(String(id))}`);
  }
}
