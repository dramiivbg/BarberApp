import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedResponseOfUserResponse } from '../models/api.model';

@Service()
export class SuperAdmin {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5277/api/superadmin';

  getAll(
    search?: string,
    pageNumber = 1,
    pageSize = 20,
  ): Observable<PagedResponseOfUserResponse> {
    let params = new HttpParams();
    if (search !== undefined) params = params.set('search', String(search));
    if (pageNumber !== undefined) {
      params = params.set('pageNumber', String(pageNumber));
    }
    if (pageSize !== undefined) {
      params = params.set('pageSize', String(pageSize));
    }

    return this.http.get<PagedResponseOfUserResponse>(this.apiUrl, { params });
  }
}
