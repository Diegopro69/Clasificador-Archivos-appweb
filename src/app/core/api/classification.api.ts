import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { timeout } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  DocumentMetadata,
  TemaIndexResponse,
  UserIndex,
} from '../models/classification.models';

@Injectable({ providedIn: 'root' })
export class ClassificationApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.api.classificationBaseUrl;
  private readonly requestTimeout = 15000;

  getMetadata(user: string, id: string) {
    return this.http.get<DocumentMetadata>(
      `${this.baseUrl}/metadata/${encodeURIComponent(user)}/${encodeURIComponent(id)}`
    ).pipe(timeout(this.requestTimeout));
  }

  getUserIndex(user: string) {
    return this.http.get<UserIndex>(`${this.baseUrl}/indices/${encodeURIComponent(user)}`).pipe(timeout(this.requestTimeout));
  }

  getUserIndexByTema(user: string, tema: string) {
    return this.http.get<TemaIndexResponse>(
      `${this.baseUrl}/indices/${encodeURIComponent(user)}/tema/${encodeURIComponent(tema)}`
    ).pipe(timeout(this.requestTimeout));
  }
}
