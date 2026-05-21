import { DocumentIndexEntry } from './classification.models';

export interface UploadDocumentResponse {
  message: string;
  id: string;
  userId: string;
}

export interface DocumentListResponse {
  user: string;
  total: number;
  documents: DocumentIndexEntry[];
}

export interface DeleteDocumentResponse {
  message: string;
  userId: string;
  id: string;
}
