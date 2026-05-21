export type DocumentUploadResponse = string;
import { DocumentIndexEntry } from './classification.models';

export interface UploadDocumentResponse {
  message: string;
  document: {
    id: string;
    user: string;
    filename: string;
    objectPath: string;
    contentType: string;
    size: number;
    status: string;
    tema: string | null;
    keywords: string[];
    createdAt: string;
    updatedAt: string;
  };
}

export interface DocumentListResponse {
  user: string;
  updatedAt: string | null;
  documents: DocumentIndexEntry[];
  byTema: Record<string, string[]>;
}

export interface DeleteDocumentResponse {
  message: string;
}

export interface UpdateDocumentRequest {
  filename?: string;
  tema?: string;
}

export interface UpdateDocumentResponse extends UploadDocumentResponse {}
