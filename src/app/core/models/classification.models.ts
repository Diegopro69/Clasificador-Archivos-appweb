export type DocumentStatus = 'pending' | 'processed' | 'processing' | 'error';

export interface DocumentClassification {
  method: 'keywords' | 'zero-shot';
  confidence: number;
}

export interface DocumentMetadata {
  id: string;
  user: string;
  filename: string;
  status: DocumentStatus | string;
  tema: string | null;
  keywords: string[];
  classification?: DocumentClassification;
}

export interface DocumentIndexEntry {
  id: string;
  filename: string;
  tema: string;
  keywords: string[];
  status: DocumentStatus | string;
  updatedAt?: string;
  size?: number;
  contentType?: string;
}

export interface UserIndex {
  user: string;
  updatedAt: string | null;
  documents: DocumentIndexEntry[];
  byTema: Record<string, string[]>;
}

export interface TemaIndexResponse {
  user: string;
  tema: string;
  total: number;
  documents: DocumentIndexEntry[];
}
