import { NextResponse } from "next/server";
import { DocumentError, MAX_UPLOAD_BYTES, processDocument } from "@/lib/documents";
import { addDocument, listDocuments } from "@/lib/store";

export const runtime = "nodejs";

export async function GET() {
  try {
    const documents = await listDocuments();
    return NextResponse.json({
      documents: documents.map(({ chunks, ...document }) => ({
        ...document,
        chunkCount: chunks.length,
      })),
    });
  } catch {
    return NextResponse.json({ error: "Could not load the local document library." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "The upload must be a valid multipart form." }, { status: 400 });
  }

  try {
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Choose a PDF or DOCX file." }, { status: 400 });
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: "Files must be 10 MB or smaller." }, { status: 413 });
    }

    const document = await processDocument(
      file.name,
      file.type,
      Buffer.from(await file.arrayBuffer()),
    );
    await addDocument(document);
    return NextResponse.json({
      document: {
        id: document.id,
        fileName: document.fileName,
        uploadedAt: document.uploadedAt,
        characterCount: document.characterCount,
        chunkCount: document.chunks.length,
      },
    }, { status: 201 });
  } catch (error) {
    const status = error instanceof DocumentError ? 400 : 500;
    const message =
      error instanceof DocumentError
        ? error.message
        : "Upload could not be completed. Check available disk space and try again.";
    return NextResponse.json({ error: message }, { status });
  }
}
