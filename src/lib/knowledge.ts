import { randomUUID } from "node:crypto";
import type { KnowledgeChunk, Source } from "@/lib/types";

const MAX_CHUNK_LENGTH = 900;
const OVERLAP_LENGTH = 120;
const SECRET_VALUE =
  /\b(password|passcode|access[\s-]?code|door[\s-]?code|pin|api[\s_-]?key|secret|token)\b\s*(?::|=|\bis\b)\s*[^\s,;]+/giu;

export function chunkText(
  text: string,
  documentId: string,
  fileName: string,
  page: number | null = null,
): KnowledgeChunk[] {
  const normalized = text
    .replace(/\r\n?/g, "\n")
    .replace(SECRET_VALUE, "$1: [redacted]")
    .replace(/[ \t]+/g, " ")
    .trim();
  if (!normalized) return [];

  const chunks: KnowledgeChunk[] = [];
  let rest = normalized;

  while (rest.length > 0) {
    let end = Math.min(rest.length, MAX_CHUNK_LENGTH);
    if (end < rest.length) {
      const boundary = Math.max(
        rest.lastIndexOf("\n", end),
        rest.lastIndexOf(". ", end),
        rest.lastIndexOf(" ", end),
      );
      if (boundary > Math.floor(MAX_CHUNK_LENGTH * 0.6)) end = boundary + 1;
    }

    const piece = rest.slice(0, end).trim();
    if (piece) {
      chunks.push({
        id: randomUUID(),
        documentId,
        fileName,
        text: piece,
        page,
        section: null,
      });
    }
    if (end >= rest.length) break;
    const next = Math.max(1, end - OVERLAP_LENGTH);
    rest = rest.slice(next).trimStart();
  }

  return chunks;
}

function terms(value: string): string[] {
  return [...new Set(value.toLocaleLowerCase().match(/[\p{L}\p{N}]{2,}/gu) ?? [])];
}

export function searchChunks(
  query: string,
  chunks: KnowledgeChunk[],
  limit = 5,
): KnowledgeChunk[] {
  const queryTerms = terms(query);
  if (!queryTerms.length) return [];

  return chunks
    .map((chunk) => {
      const content = chunk.text.toLocaleLowerCase();
      const score = queryTerms.reduce((total, term) => {
        const matches = content.match(new RegExp(escapeRegExp(term), "gu"))?.length ?? 0;
        return total + Math.min(matches, 3);
      }, 0);
      return { chunk, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ chunk }) => chunk);
}

export function toSources(chunks: KnowledgeChunk[]): Source[] {
  return chunks.map((chunk) => ({
    id: chunk.id,
    fileName: chunk.fileName,
    page: chunk.page,
    excerpt: chunk.text.slice(0, 360),
  }));
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
