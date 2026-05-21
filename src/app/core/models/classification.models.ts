export type DocumentStatus = 'pending' | 'processed' | 'processing' | 'error';

export interface DocumentClassification {
  method: string;
  confidence: number;
}

export interface DocumentMetadata {
  id: string;
  userId?: string;
  filename: string;
  status: DocumentStatus | string;
  tema: string | null;
  subtema?: string | null;
  keywords: string[];
  classification?: DocumentClassification;
  esCientifico?: boolean;
  razonRechazo?: string | null;
  updatedAt?: string | null;
}

export interface DocumentIndexEntry {
  id: string;
  filename: string;
  name?: string;
  tema: string;
  subtema?: string | null;
  keywords: string[];
  status: DocumentStatus | string;
  updatedAt?: string;
  classification?: DocumentClassification | null;
  esCientifico?: boolean;
  razonRechazo?: string | null;
}

export interface UserIndex {
  user: string;
  updatedAt: string | null;
  documents: DocumentIndexEntry[];
  byTema: Record<string, string[]>;
  bySubtema?: Record<string, string[]>;
  userId?: string;
  version?: number;
}

export interface TemaIndexResponse {
  user: string;
  tema: string;
  total: number;
  documents: DocumentIndexEntry[];
}
