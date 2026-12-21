import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { CommentResponse, CreateCommentRequest, PagedCommentResponse } from '../models/api.model';

@Service()
export class Comment {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5277/api/comment';

  create(request: CreateCommentRequest): Observable<CommentResponse> {
    return this.http.post<CommentResponse>(this.apiUrl, request);
  }

  getAll(branchId: number, pageNumber = 1, pageSize = 20): Observable<PagedCommentResponse> {
    let params = new HttpParams();
    if (pageNumber !== undefined) params = params.set('pageNumber', String(pageNumber));
    if (pageSize !== undefined) params = params.set('pageSize', String(pageSize));
    return this.http.get<PagedCommentResponse>(`${this.apiUrl}/branch/${encodeURIComponent(String(branchId))}`, { params });
  }
}
