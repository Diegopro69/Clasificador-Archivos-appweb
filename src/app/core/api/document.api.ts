import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { timeout } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  DeleteDocumentResponse,
  DocumentListResponse,
  UpdateDocumentRequest,
  UpdateDocumentResponse,
  UploadDocumentResponse,
} from '../models/document.models';

@Injectable({ providedIn: 'root' })
export class DocumentApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.api.documentBaseUrl;
  private readonly requestTimeout = 30000;

  uploadDocument(file: File, user: string) {
    const form = new FormData();
    form.append('file', file);
    form.append('user', user);

    return this.http.post<UploadDocumentResponse>(`${this.baseUrl}/upload`, form).pipe(timeout(this.requestTimeout));
  }

  listDocuments(user: string) {
    return this.http
      .get<DocumentListResponse>(`${this.baseUrl}/documents/${encodeURIComponent(user)}`)
      .pipe(timeout(this.requestTimeout));
  }

  getDocumentUrl(user: string, id: string) {
    return `${this.baseUrl}/documents/${encodeURIComponent(user)}/${encodeURIComponent(id)}/download`;
  }

  downloadDocument(user: string, id: string) {
    return this.http.get(this.getDocumentUrl(user, id), {
      responseType: 'blob',
      observe: 'response',
    }).pipe(timeout(this.requestTimeout));
  }

  deleteDocument(user: string, id: string) {
    return this.http.delete<DeleteDocumentResponse>(
      `${this.baseUrl}/documents/${encodeURIComponent(user)}/${encodeURIComponent(id)}`
    ).pipe(timeout(this.requestTimeout));
  }

  updateDocument(user: string, id: string, payload: UpdateDocumentRequest) {
    return this.http.patch<UpdateDocumentResponse>(
      `${this.baseUrl}/documents/${encodeURIComponent(user)}/${encodeURIComponent(id)}`,
      payload
    ).pipe(timeout(this.requestTimeout));
  }
}
