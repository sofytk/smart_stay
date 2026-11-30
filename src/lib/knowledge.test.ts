import { describe, expect, it } from "vitest";
import { detectLocale, localAnswer } from "@/lib/concierge";
import {
  validateDocument,
  DocumentError,
  MAX_UPLOAD_BYTES,
  processDocument,
} from "@/lib/documents";
import { chunkText, searchChunks } from "@/lib/knowledge";

const MINIMAL_DOCX =
  "UEsDBBQAAAAIAAeVcV15bjPX6AAAAK0BAAATAAAAW0NvbnRlbnRfVHlwZXNdLnhtbH1QyU7DMBD9FWuuKHHggBCK0wPLETiUDxjZk8SqN3nc0v49Tlt6QIXjzFv1+tXeO7GjzDYGBbdtB4KCjsaGScHn+rV5AMEFg0EXAyk4EMNq6NeHRCyqNrCCuZT0KCXrmTxyGxOFiowxeyz1zJNMqDc4kbzrunupYygUSlMWDxj6Zxpx64p42df3qUcmxyCeTsQlSwGm5KzGUnG5C+ZXSnNOaKvyyOHZJr6pBJBXExbk74Cz7r0Ok60h8YG5vKGvLPkVs5Em6q2vyvZ/mys94zhaTRf94pZy1MRcF/euvSAebfjpL49zD99QSwMEFAAAAAgAB5VxXZv9N+qtAAAAKQEAAAsAAABfcmVscy8ucmVsc43POw7CMAwG4KtE3mlaBoRQ0y4IqSsqB7ASN61oHkrCo7cnAwNFDIy2f3+W6/ZpZnanECdnBVRFCYysdGqyWsClP232wGJCq3B2lgQsFKFt6jPNmPJKHCcfWTZsFDCm5A+cRzmSwVg4TzZPBhcMplwGzT3KK2ri27Lc8fBpwNpknRIQOlUB6xdP/9huGCZJRydvhmz6ceIrkWUMmpKAhwuKq3e7yCzwpuarF5sXUEsDBBQAAAAIAAeVcV1dmYjgrgAAAO4AAAARAAAAd29yZC9kb2N1bWVudC54bWxFjjEOwjAMRa8SZacpDAhVbZEYmBngACExpaKxK9tQuD1NGVie5f/lJ9f7dxrMC1h6wsaui9IawECxx66xl/NxtbNG1GP0AyE09gNi9209VZHCMwGqmQUo1dTYu+pYOSfhDslLQSPg3N2Ik9d55c5NxHFkCiAy+9PgNmW5dcn3aLPySvGT55jBGdoeGPzj5kXNFboexXg1Ai/Aona5z+SFy5VA0BO7Jfjp3P/V9gtQSwECFAMUAAAACAAHlXFdeW4z1+gAAACtAQAAEwAAAAAAAAAAAAAAgAEAAAAAW0NvbnRlbnRfVHlwZXNdLnhtbFBLAQIUAxQAAAAIAAeVcV2b/TfqrQAAACkBAAALAAAAAAAAAAAAAACAARkBAABfcmVscy8ucmVsc1BLAQIUAxQAAAAIAAeVcV1dmYjgrgAAAO4AAAARAAAAAAAAAAAAAACAAe8BAAB3b3JkL2RvY3VtZW50LnhtbFBLBQYAAAAAAwADALkAAADMAgAAAAA=";

function onePagePdf(): Buffer {
  const content = "BT /F1 12 Tf 72 720 Td (Check in starts at 3 PM) Tj ET";
  const bodies = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${Buffer.byteLength(content, "ascii")} >>\nstream\n${content}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const [index, body] of bodies.entries()) {
    offsets.push(Buffer.byteLength(pdf, "ascii"));
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  }
  const xrefOffset = Buffer.byteLength(pdf, "ascii");
  pdf += `xref\n0 ${bodies.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${bodies.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf, "ascii");
}

describe("document text handling", () => {
  it("creates bounded chunks with stable document source metadata", () => {
    const text = `${"Reception is open every day. ".repeat(100)}`;
    const chunks = chunkText(text, "doc-1", "guide.pdf");
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((chunk) => chunk.text.length <= 900)).toBe(true);
    expect(chunks.every((chunk) => chunk.documentId === "doc-1" && chunk.fileName === "guide.pdf")).toBe(true);
    expect(chunks[0].text).toContain("Reception");
  });

  it("redacts labelled credentials before indexing or displaying source excerpts", () => {
    const [chunk] = chunkText("Wi-Fi password: correct-horse-123. Lobby is open.", "doc", "guide.pdf");
    expect(chunk.text).not.toContain("correct-horse-123");
    expect(chunk.text).toContain("[redacted]");
    expect(chunk.text).toContain("Lobby is open.");
  });

  it("searches case-insensitively and returns relevant fragments first", () => {
    const chunks = [
      ...chunkText("The garden closes at sunset.", "a", "garden.docx"),
      ...chunkText("Breakfast begins at seven.", "b", "breakfast.docx"),
    ];
    expect(searchChunks("BREAKFAST", chunks)[0].fileName).toBe("breakfast.docx");
    expect(searchChunks("unknown topic", chunks)).toHaveLength(0);
  });

  it("refuses unsupported and signature-mismatched uploads", () => {
    expect(() => validateDocument("rules.txt", "text/plain", Buffer.from("hello"))).toThrow(DocumentError);
    expect(() => validateDocument("fake.pdf", "application/pdf", Buffer.from("not pdf"))).toThrow(/valid PDF/);
    expect(validateDocument("valid.pdf", "application/pdf", Buffer.from("%PDF-1.7"))).toBe("pdf");
    expect(validateDocument("valid.docx", "application/octet-stream", Buffer.from([0x50, 0x4b]))).toBe("docx");
    expect(() =>
      validateDocument("large.pdf", "application/pdf", Buffer.alloc(MAX_UPLOAD_BYTES + 1)),
    ).toThrow(/10 MB/);
  });

  it("extracts a PDF page and keeps its source page number", async () => {
    const document = await processDocument("rules.pdf", "application/pdf", onePagePdf());
    expect(document.chunks[0].text).toContain("Check in starts at 3 PM");
    expect(document.chunks[0].page).toBe(1);
    expect(document.chunks[0].fileName).toBe("rules.pdf");
  });

  it("extracts searchable text from a DOCX package", async () => {
    const document = await processDocument(
      "guest-guide.docx",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      Buffer.from(MINIMAL_DOCX, "base64"),
    );
    expect(document.chunks[0].text).toContain("Breakfast begins at seven.");
    expect(document.chunks[0].fileName).toBe("guest-guide.docx");
  });

  it("uses a safe unknown answer and flags relevant multi-document matches", () => {
    const chunks = [
      ...chunkText("Breakfast is served from seven.", "a", "one.pdf"),
      ...chunkText("Breakfast is served until ten.", "b", "two.docx"),
    ];
    expect(localAnswer("What about parking?", "en", chunks).sources).toHaveLength(0);
    const answer = localAnswer("When is breakfast?", "en", chunks);
    expect(answer.answer).toContain("more than one document");
    expect(answer.sources).toHaveLength(2);
  });

  it("detects the four supported response languages when the guest has not chosen one", () => {
    expect(detectLocale("Где находится стойка регистрации?")).toBe("ru");
    expect(detectLocale("Wann ist das Frühstück?")).toBe("de");
    expect(detectLocale("Var ligger receptionen?")).toBe("sv");
    expect(detectLocale("Where is reception?")).toBe("en");
  });
});
