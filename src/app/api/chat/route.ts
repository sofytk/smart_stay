import { NextResponse } from "next/server";
import { answerWithModel, detectLocale, localAnswer } from "@/lib/concierge";
import { searchChunks, toSources } from "@/lib/knowledge";
import { listDocuments } from "@/lib/store";
import type { Locale } from "@/lib/types";

const locales = new Set<Locale>(["ru", "en", "de", "sv"]);

export async function GET() {
  const llmEnabled =
    Boolean(process.env.OPENAI_API_KEY) &&
    process.env.ALLOW_LLM_DOCUMENT_CONTEXT === "true";
  return NextResponse.json({ llmEnabled, documentTextSentExternally: llmEnabled });
}

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json().catch(() => undefined);
    if (!body || typeof body !== "object" || !("question" in body)) {
      return NextResponse.json({ error: "Enter a question." }, { status: 400 });
    }
    const { question, locale } = body as { question: unknown; locale?: unknown };
    if (typeof question !== "string" || !question.trim() || question.length > 1200) {
      return NextResponse.json({ error: "Questions must be 1–1,200 characters." }, { status: 400 });
    }
    if (locale !== undefined && (typeof locale !== "string" || !locales.has(locale as Locale))) {
      return NextResponse.json({ error: "Choose a supported language." }, { status: 400 });
    }
    const responseLocale = (locale as Locale | undefined) ?? detectLocale(question);

    const documents = await listDocuments();
    const chunks = documents.flatMap((document) => document.chunks);
    const matches = searchChunks(question.trim(), chunks);
    const answer = await answerWithModel(question.trim(), responseLocale, matches);
    return NextResponse.json({
          answer,
          sources: toSources(matches),
          mode: "llm",
        });
      } 
  catch {
    return NextResponse.json({ error: "The question could not be processed. Please try again." }, { status: 500 });
  }
}
