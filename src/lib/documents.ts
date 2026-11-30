import path from "node:path";
import { randomUUID } from "node:crypto";
import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";
import { chunkText } from "@/lib/knowledge";
import type { KnowledgeDocument } from "@/lib/types";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_PDF_PAGES = 100;
const MAX_EXTRACTED_CHARACTERS = 500_000;
const PDF_MIME = "application/pdf";
const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export class DocumentError extends Error {}

export function validateDocument(
  fileName: string,
  mimeType: string,
  bytes: Buffer,
): "pdf" | "docx" {
  const extension = path.extname(fileName).toLowerCase();
  if (bytes.length === 0) throw new DocumentError("The selected file is empty.");
  if (bytes.length > MAX_UPLOAD_BYTES) {
    throw new DocumentError("Files must be 10 MB or smaller.");
  }

  if (extension === ".pdf") {
    if (mimeType && mimeType !== PDF_MIME && mimeType !== "application/octet-stream") {
      throw new DocumentError("The file type does not match the .pdf extension.");
    }
    if (bytes.subarray(0, 5).toString("ascii") !== "%PDF-") {
      throw new DocumentError("This does not appear to be a valid PDF file.");
    }
    return "pdf";
  }

  if (extension === ".docx") {
    if (
      mimeType &&
      mimeType !== DOCX_MIME &&
      mimeType !== "application/octet-stream"
    ) {
      throw new DocumentError("The file type does not match the .docx extension.");
    }
    if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
      throw new DocumentError("This does not appear to be a valid DOCX file.");
    }
    return "docx";
  }

  throw new DocumentError("Upload a PDF or DOCX file.");
}

export async function processDocument(
  originalName: string,
  mimeType: string,
  bytes: Buffer,
): Promise<KnowledgeDocument> {
  const kind = validateDocument(originalName, mimeType, bytes);
  const fileName = path
    .basename(originalName.replace(/\\/g, "/"))
    .replace(/[\u0000-\u001f]/g, "")
    .slice(0, 180);
  let text = "";
  let pdfPages: Array<{ page: number; text: string }> = [];

  try {
    if (kind === "pdf") {
      const parser = new PDFParse({
        data: new Uint8Array(bytes),
        isEvalSupported: false,
        stopAtErrors: true,
        verbosity: 0,
      });
      try {
        const parsed = await parser.getText({ first: MAX_PDF_PAGES });
        if (parsed.total > MAX_PDF_PAGES) {
          throw new DocumentError(`PDFs must have ${MAX_PDF_PAGES} pages or fewer.`);
        }
        pdfPages = parsed.pages.map(({ num, text: pageText }) => ({
          page: num,
          text: pageText.replace(/\s+/g, " ").trim(),
        }));
        text = parsed.text;
      } finally {
        await parser.destroy();
      }
    } else {
      const result = await mammoth.extractRawText({ buffer: bytes });
      text = result.value;
    }
  } catch (error) {
    if (error instanceof DocumentError) throw error;
    throw new DocumentError("The document could not be read. Check that it is not damaged, password-protected, or over the PDF page limit.");
  }

  text = text.replace(/\u0000/g, "").replace(/\s+/g, " ").trim();
  if (!text) {
    throw new DocumentError("No readable text was found. Scanned PDFs need OCR, which this MVP does not include.");
  }

  const id = randomUUID();
  if (text.length > MAX_EXTRACTED_CHARACTERS) {
    throw new DocumentError("The extracted text is too large for this MVP (maximum 500,000 characters).");
  }
  const chunks =
    kind === "pdf"
      ? pdfPages.flatMap(({ page, text: pageText }) =>
          chunkText(pageText, id, fileName, page),
        )
      : chunkText(text, id, fileName);
  if (!chunks.length) throw new DocumentError("No searchable text was found in the document.");

  return {
    id,
    fileName,
    uploadedAt: new Date().toISOString(),
    characterCount: text.length,
    chunks,
  };
}
