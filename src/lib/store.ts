import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { KnowledgeDocument, TestRequest } from "@/lib/types";

const DATA_DIR = path.join(process.cwd(), "data");
let writeQueue: Promise<void> = Promise.resolve();

async function load<T>(name: string): Promise<T[]> {
  try {
    const content = await readFile(path.join(DATA_DIR, name), "utf8");
    const parsed: unknown = JSON.parse(content);
    if (!Array.isArray(parsed)) throw new Error("Stored data is invalid.");
    return parsed as T[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

async function save<T>(name: string, values: T[]): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true, mode: 0o700 });
  const target = path.join(DATA_DIR, name);
  const temporary = `${target}.${randomUUID()}.tmp`;
  await writeFile(temporary, JSON.stringify(values, null, 2), { mode: 0o600 });
  await rename(temporary, target);
}

async function mutate<T, R>(
  name: string,
  change: (values: T[]) => { values: T[]; result: R },
): Promise<R> {
  let result!: R;
  const operation = writeQueue.then(async () => {
    const values = await load<T>(name);
    const updated = change(values);
    await save(name, updated.values);
    result = updated.result;
  });
  writeQueue = operation.catch(() => undefined);
  await operation;
  return result;
}

export const listDocuments = () => load<KnowledgeDocument>("documents.json");

export const addDocument = (document: KnowledgeDocument) =>
  mutate<KnowledgeDocument, KnowledgeDocument>("documents.json", (documents) => ({
    values: [document, ...documents],
    result: document,
  }));

export const deleteDocument = (id: string) =>
  mutate<KnowledgeDocument, boolean>("documents.json", (documents) => ({
    values: documents.filter((document) => document.id !== id),
    result: documents.some((document) => document.id === id),
  }));

export const addTestRequest = (topic: string, message: string) =>
  mutate<TestRequest, TestRequest>("requests.json", (requests) => {
    const request = {
      id: randomUUID(),
      topic,
      message,
      createdAt: new Date().toISOString(),
    };
    return { values: [request, ...requests].slice(0, 200), result: request };
  });
