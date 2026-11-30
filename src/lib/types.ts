export type Locale = "ru" | "en" | "de" | "sv";

export interface KnowledgeChunk {
  id: string;
  documentId: string;
  fileName: string;
  text: string;
  page: number | null;
  section: string | null;
}

export interface KnowledgeDocument {
  id: string;
  fileName: string;
  uploadedAt: string;
  characterCount: number;
  chunks: KnowledgeChunk[];
}

export interface DocumentSummary {
  id: string;
  fileName: string;
  uploadedAt: string;
  characterCount: number;
  chunkCount: number;
}

export interface TestRequest {
  id: string;
  topic: string;
  message: string;
  createdAt: string;
}

export interface Source {
  id: string;
  fileName: string;
  page: number | null;
  excerpt: string;
}
