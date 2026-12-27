import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { BranchResponse, CreateBranchRequest, NearbyBranchResponse, PagedBranchResponse, SetBranchStatusRequest, UpdateBranchRequest } from '../models/api.model';

@Service()
export class Branch {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5277/api/branch';

  create(request: CreateBranchRequest): Observable<BranchResponse> {
    return this.http.post<BranchResponse>(this.apiUrl, request);
  }

  getAll(barberShopId?: number, search?: string, pageNumber = 1, pageSize = 20): Observable<PagedBranchResponse> {
    let params = new HttpParams();
    if (barberShopId !== undefined) params = params.set('barberShopId', String(barberShopId));
    if (search !== undefined) params = params.set('search', String(search));
    if (pageNumber !== undefined) params = params.set('pageNumber', String(pageNumber));
    if (pageSize !== undefined) params = params.set('pageSize', String(pageSize));
    return this.http.get<PagedBranchResponse>(this.apiUrl, { params });
  }

  getById(id: number): Observable<BranchResponse> {
    return this.http.get<BranchResponse>(`${this.apiUrl}/${encodeURIComponent(String(id))}`);
  }

  getNearby(latitude: number, longitude: number, radiusKm = 10): Observable<NearbyBranchResponse[]> {
    const params = new HttpParams()
      .set('latitude', String(latitude))
      .set('longitude', String(longitude))
      .set('radiusKm', String(radiusKm));
    return this.http.get<NearbyBranchResponse[]>(`${this.apiUrl}/nearby`, { params });
  }

  update(id: number, request: UpdateBranchRequest): Observable<BranchResponse> {
    return this.http.put<BranchResponse>(`${this.apiUrl}/${encodeURIComponent(String(id))}`, request);
  }

  setStatus(id: number, request: SetBranchStatusRequest): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/${encodeURIComponent(String(id))}/status`, request);
  }
}
