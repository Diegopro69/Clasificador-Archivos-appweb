import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { timeout } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  DeleteDocumentResponse,
  DocumentListResponse,
  UploadDocumentResponse,
} from '../models/document.models';

@Injectable({ providedIn: 'root' })
export class DocumentApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.api.documentBaseUrl;
  private readonly requestTimeout = 30000;

  uploadDocument(file: File, userId: string) {
    const form = new FormData();
    form.append('file', file);
    form.append('userId', userId);

    return this.http.post<UploadDocumentResponse>(`${this.baseUrl}/upload`, form).pipe(timeout(this.requestTimeout));
  }

  listDocuments(userId: string) {
    return this.http
      .get<DocumentListResponse>(`${environment.api.classificationBaseUrl}/documents/${encodeURIComponent(userId)}`)
      .pipe(timeout(this.requestTimeout));
  }

  getDocumentUrl(userId: string, id: string) {
    return `${this.baseUrl}/download/${encodeURIComponent(userId)}/${encodeURIComponent(id)}`;
  }

  downloadDocument(userId: string, id: string) {
    return this.http.get(this.getDocumentUrl(userId, id), {
      responseType: 'blob',
      observe: 'response',
    }).pipe(timeout(this.requestTimeout));
  }

  deleteDocument(userId: string, id: string) {
    return this.http.delete<DeleteDocumentResponse>(
      `${this.baseUrl}/documents/${encodeURIComponent(userId)}/${encodeURIComponent(id)}`
    ).pipe(timeout(this.requestTimeout));
  }
}
