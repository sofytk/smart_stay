import { NextResponse } from "next/server";
import { addTestRequest } from "@/lib/store";

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json().catch(() => undefined);
    if (!body || typeof body !== "object" || !("topic" in body) || !("message" in body)) {
      return NextResponse.json({ error: "Enter a topic and a message." }, { status: 400 });
    }
    const { topic, message } = body as { topic: unknown; message: unknown };
    if (
      typeof topic !== "string" ||
      typeof message !== "string" ||
      !topic.trim() ||
      !message.trim() ||
      topic.length > 100 ||
      message.length > 1200
    ) {
      return NextResponse.json({ error: "Topic and message are required (up to 1,200 characters)." }, { status: 400 });
    }
    const saved = await addTestRequest(topic.trim(), message.trim());
    return NextResponse.json(
      {
        request: { id: saved.id, createdAt: saved.createdAt },
        demoOnly: true,
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json({ error: "The demo request could not be saved." }, { status: 500 });
  }
}
