import { NextResponse } from "next/server";
import { deleteDocument } from "@/lib/store";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    if (!/^[\w-]{10,80}$/.test(id)) {
      return NextResponse.json({ error: "Invalid document ID." }, { status: 400 });
    }
    const deleted = await deleteDocument(id);
    if (!deleted) return NextResponse.json({ error: "Document not found." }, { status: 404 });
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json({ error: "Could not delete the document." }, { status: 500 });
  }
}
