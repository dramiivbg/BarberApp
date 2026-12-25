import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { CreateCutRequest, CutResponse, PagedCutResponse, UpdateCutRequest } from '../models/api.model';

@Service()
export class Cut {
  private readonly http = inject(HttpClient);
  private readonly backendUrl = 'http://localhost:5277';
  private readonly apiUrl = `${this.backendUrl}/api/cut`;

  getImageUrl(imageUrl: string | null | undefined): string | null {
    const value = imageUrl?.trim();
    if (!value) return null;
    if (/^(https?:)?\/\//i.test(value) || /^data:image\//i.test(value) || /^blob:/i.test(value)) {
      return value.startsWith('//') ? `http:${value}` : value;
    }
    return `${this.backendUrl}/${value.replace(/^\/+/, '')}`;
  }

  create(request: CreateCutRequest): Observable<CutResponse> {
    return this.http.post<CutResponse>(this.apiUrl, request);
  }

  uploadImage(id: number, file: File): Observable<void> {
    const allowedTypes = new Set(['image/png', 'image/svg+xml', 'image/webp']);
    const allowedExtensions = /\.(png|svg|webp)$/i;
    const hasAllowedFormat = file.type
      ? allowedTypes.has(file.type.toLowerCase())
      : allowedExtensions.test(file.name);
    if (!hasAllowedFormat) {
      throw new Error('Solo se aceptan imágenes PNG, SVG o WebP.');
    }
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<void>(`${this.apiUrl}/${encodeURIComponent(String(id))}/image`, formData);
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
