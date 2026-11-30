"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import type { DocumentSummary, Locale, Source } from "@/lib/types";

type ChatMessage = {
  id: string;
  role: "assistant" | "user";
  text: string;
  sources?: Source[];
};

type Copy = {
  guestModule: string;
  hotelModule: string;
  welcome: string;
  welcomeHint: string;
  prompts: string[];
  placeholder: string;
  send: string;
  loading: string;
  retry: string;
  employee: string;
  local: string;
  external: string;
  documents: string;
  documentsHint: string;
  upload: string;
  supported: string;
  emptyDocs: string;
  delete: string;
  uploading: string;
  requestTitle: string;
  requestHint: string;
  topic: string;
  message: string;
  submit: string;
  close: string;
  saved: string;
  demoNote: string;
  page: string;
};

const copy: Record<Locale, Copy> = {
  en: {
    guestModule: "Guest module",
    hotelModule: "Hotel module",
    welcome: "Good morning! How can I help?",
    welcomeHint: "Ask about breakfast hours, check-in rules, Wi-Fi, or any hotel service.",
    prompts: [
      "What time does breakfast start?",
      "What are the check-in rules?",
      "Is there information about Wi-Fi?",
    ],
    placeholder: "Ask",
    send: "Send",
    loading: "Looking through hotel information…",
    retry: "Try again",
    employee: "Contact a team member",
    local: "Answers stay on this app unless an AI provider is enabled.",
    external: "AI is enabled. Relevant document excerpts may be sent to the AI provider.",
    documents: "Hotel knowledge base",
    documentsHint: "Upload internal hotel documents to make them searchable for guests.",
    upload: "Choose a PDF or DOCX",
    supported: "PDF or DOCX · up to 10 MB · up to 100 pages · no OCR",
    emptyDocs: "No documents yet. Upload a PDF or DOCX to get started.",
    delete: "Delete",
    uploading: "Reading document…",
    requestTitle: "Contact hotel staff",
    requestHint: "Leave a request and our team will assist you shortly.",
    topic: "Topic",
    message: "How can we help you?",
    submit: "Send request",
    close: "Close",
    saved: "Request saved locally.",
    demoNote: "Please do not include passport, payment, or other sensitive information.",
    page: "p.",
  },
  ru: {
    guestModule: "Модуль гостя",
    hotelModule: "Модуль для отеля",
    welcome: "Доброе утро! Чем я могу помочь?",
    welcomeHint: "Спросите о времени завтрака, правилах заселения, Wi-Fi или услугах отеля.",
    prompts: [
      "Во сколько начинается завтрак?",
      "Какие правила заселения?",
      "Есть ли информация о Wi-Fi?",
    ],
    placeholder: "Спросить",
    send: "Отправить",
    loading: "Ищу информацию отеля…",
    retry: "Повторить",
    employee: "Связаться с сотрудником",
    local: "Ответы остаются в приложении, пока не подключён ИИ-провайдер.",
    external: "ИИ включён. Выдержки из документов могут передаваться ИИ-провайдеру.",
    documents: "База знаний отеля",
    documentsHint: "Загрузите документы отеля (правила, меню, памятки), чтобы консьерж отвечал по ним.",
    upload: "Выбрать PDF или DOCX",
    supported: "PDF или DOCX · до 10 МБ · до 100 стр. · без OCR",
    emptyDocs: "Документов пока нет. Загрузите PDF или DOCX.",
    delete: "Удалить",
    uploading: "Читаю документ…",
    requestTitle: "Связаться с персоналом",
    requestHint: "Оставьте обращение, и сотрудник отеля свяжется с вами.",
    topic: "Тема",
    message: "Чем вам помочь?",
    submit: "Отправить заявку",
    close: "Закрыть",
    saved: "Заявка сохранена локально.",
    demoNote: "Не указывайте данные паспорта, оплаты или другую конфиденциальную информацию.",
    page: "стр.",
  },
  de: {
    guestModule: "Gastmodul",
    hotelModule: "Hotelmodul",
    welcome: "Guten Morgen! Wie kann ich helfen?",
    welcomeHint: "Fragen Sie nach Frühstückszeiten, Check-in-Regeln, WLAN oder Hotelservices.",
    prompts: [
      "Wann beginnt das Frühstück?",
      "Welche Check-in-Regeln gibt es?",
      "Gibt es Informationen zum WLAN?",
    ],
    placeholder: "Fragen",
    send: "Senden",
    loading: "Hotelinformationen werden durchsucht…",
    retry: "Erneut versuchen",
    employee: "Mitarbeiter kontaktieren",
    local: "Antworten bleiben in dieser App, sofern kein KI-Anbieter aktiviert ist.",
    external: "KI ist aktiviert. Dokumentauszüge können an den Anbieter gesendet werden.",
    documents: "Hotel-Wissensdatenbank",
    documentsHint: "Laden Sie interne Hotelinformationen hoch.",
    upload: "PDF oder DOCX auswählen",
    supported: "PDF oder DOCX · bis 10 MB · bis 100 Seiten · kein OCR",
    emptyDocs: "Noch keine Dokumente. Laden Sie ein PDF oder DOCX hoch.",
    delete: "Löschen",
    uploading: "Dokument wird gelesen…",
    requestTitle: "Mitarbeiter kontaktieren",
    requestHint: "Hinterlassen Sie eine Anfrage für das Hotelteam.",
    topic: "Thema",
    message: "Wobei benötigen Sie Hilfe?",
    submit: "Anfrage senden",
    close: "Schließen",
    saved: "Anfrage lokal gespeichert.",
    demoNote: "Bitte geben Sie keine Pass- oder Zahlungsdaten ein.",
    page: "S.",
  },
  sv: {
    guestModule: "Gästmodul",
    hotelModule: "Hotellmodul",
    welcome: "God morgon! Hur kan jag hjälpa till?",
    welcomeHint: "Fråga om frukosttider, incheckningsregler, Wi-Fi eller hotellets tjänster.",
    prompts: [
      "Vilken tid börjar frukosten?",
      "Vilka incheckningsregler gäller?",
      "Finns det information om Wi-Fi?",
    ],
    placeholder: "Fråga",
    send: "Skicka",
    loading: "Söker i hotellinformationen…",
    retry: "Försök igen",
    employee: "Kontakta personal",
    local: "Svar stannar i appen om ingen AI-leverantör är aktiverad.",
    external: "AI är aktiverat. Dokumentutdrag kan skickas till AI-leverantören.",
    documents: "Hotellets kunskapsbas",
    documentsHint: "Ladda upp intern hotellinformation för sökning.",
    upload: "Välj PDF eller DOCX",
    supported: "PDF eller DOCX · upp till 10 MB · högst 100 sidor · ingen OCR",
    emptyDocs: "Inga dokument ännu. Ladda upp en PDF eller DOCX.",
    delete: "Ta bort",
    uploading: "Läser dokument…",
    requestTitle: "Kontakta personal",
    requestHint: "Lämna en förfrågan till hotellpersonalen.",
    topic: "Ämne",
    message: "Vad behöver du hjälp med?",
    submit: "Skicka förfrågan",
    close: "Stäng",
    saved: "Förfrågan sparad lokalt.",
    demoNote: "Ange inte pass- eller betalningsuppgifter.",
    page: "s.",
  },
};

const languageNames: Record<Locale, string> = {
  ru: "Русский",
  en: "English",
  de: "Deutsch",
  sv: "Svenska",
};

const historyKey = "smartai-chat-v1";

async function responseJson<T>(response: Response): Promise<T> {
  const data: unknown = await response.json();
  if (!response.ok) {
    const message =
      data && typeof data === "object" && "error" in data && typeof data.error === "string"
        ? data.error
        : "Something went wrong. Please try again.";
    throw new Error(message);
  }
  return data as T;
}

export default function Home() {
  const [locale, setLocale] = useState<Locale>("ru");
  const [localeSelected, setLocaleSelected] = useState(false);
  const [tab, setTab] = useState<"chat" | "library">("chat");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [lastQuestion, setLastQuestion] = useState("");
  const [docs, setDocs] = useState<DocumentSummary[]>([]);
  const [docsError, setDocsError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [llmEnabled, setLlmEnabled] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [requestBusy, setRequestBusy] = useState(false);
  const [requestStatus, setRequestStatus] = useState("");
  const [requestError, setRequestError] = useState("");
  const [topic, setTopic] = useState("");
  const [requestMessage, setRequestMessage] = useState("");

  const fileInput = useRef<HTMLInputElement>(null);
  const feed = useRef<HTMLDivElement>(null);
  const t = copy[locale];

  useEffect(() => {
    const browserLocale = navigator.language.split("-")[0];
    if (browserLocale === "en" || browserLocale === "de" || browserLocale === "sv" || browserLocale === "ru") {
      setLocale(browserLocale);
    }
    try {
      const saved = localStorage.getItem(historyKey);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) setMessages(parsed as ChatMessage[]);
      }
    } catch {
      localStorage.removeItem(historyKey);
    }
    void loadDocuments();
    void fetch("/api/chat")
      .then((response) => responseJson<{ llmEnabled: boolean }>(response))
      .then((data) => setLlmEnabled(data.llmEnabled))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (messages.length) {
      localStorage.setItem(historyKey, JSON.stringify(messages.slice(-60)));
    }
  }, [messages]);

  useEffect(() => {
    if (feed.current) {
      feed.current.scrollTop = feed.current.scrollHeight;
    }
  }, [messages, busy, error]);

  async function loadDocuments() {
    setDocsError("");
    try {
      const data = await responseJson<{ documents: DocumentSummary[] }>(await fetch("/api/documents"));
      setDocs(data.documents);
    } catch (caught) {
      setDocsError(caught instanceof Error ? caught.message : "Could not load documents.");
    }
  }

  async function ask(rawQuestion: string, addUserMessage = true) {
    const value = rawQuestion.trim();
    if (!value || busy) return;
    setBusy(true);
    setError("");
    setLastQuestion(value);
    if (addUserMessage) {
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: "user", text: value }]);
      setQuestion("");
    }
    try {
      const data = await responseJson<{ answer: string; sources: Source[]; notice?: string }>(
        await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question: value, locale: localeSelected ? locale : undefined }),
        }),
      );
      setMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), role: "assistant", text: data.answer, sources: data.sources },
      ]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not send your question.");
    } finally {
      setBusy(false);
    }
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ask(question);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void ask(question);
    }
  }

  async function uploadFile(event: FormEvent<HTMLInputElement>) {
    const file = (event.currentTarget as HTMLInputElement).files?.[0];
    if (!file) return;
    setUploading(true);
    setDocsError("");
    const form = new FormData();
    form.append("file", file);
    try {
      await responseJson(await fetch("/api/documents", { method: "POST", body: form }));
      await loadDocuments();
    } catch (caught) {
      setDocsError(caught instanceof Error ? caught.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function removeDocument(id: string) {
    if (!window.confirm("Удалить этот документ и извлечённый из него текст?")) return;
    setDocsError("");
    try {
      await responseJson(await fetch(`/api/documents/${encodeURIComponent(id)}`, { method: "DELETE" }));
      await loadDocuments();
    } catch (caught) {
      setDocsError(caught instanceof Error ? caught.message : "Could not delete the document.");
    }
  }

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRequestBusy(true);
    setRequestError("");
    setRequestStatus("");
    try {
      await responseJson(
        await fetch("/api/requests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ topic, message: requestMessage }),
        }),
      );
      setRequestStatus(t.saved);
      setTopic("");
      setRequestMessage("");
    } catch (caught) {
      setRequestError(caught instanceof Error ? caught.message : "Could not save request.");
    } finally {
      setRequestBusy(false);
    }
  }

  return (
    <main className="app-shell">
      {/* Верхние вкладки навигации */}
      <nav className="top-tabs" aria-label="Разделы консьержа">
        <button
          type="button"
          className={`top-tab ${tab === "chat" ? "active" : ""}`}
          onClick={() => setTab("chat")}
          aria-current={tab === "chat" ? "page" : undefined}
        >
          {t.guestModule}
        </button>
        <button
          type="button"
          className={`top-tab ${tab === "library" ? "active" : ""}`}
          onClick={() => setTab("library")}
          aria-current={tab === "library" ? "page" : undefined}
        >
          {t.hotelModule}
          {docs.length > 0 && <span className="count-badge">{docs.length}</span>}
        </button>
      </nav>

      {/* Центральная стеклянная карточка */}
      <section className="glass-card">
        {/* Верхняя панель внутри карточки: выбор языка + иконка сотрудника */}
        <header className="card-header">
          <label className="language-pill">
            <span className="sr-only">Выбор языка</span>
            <select
              value={locale}
              onChange={(event) => {
                setLocale(event.target.value as Locale);
                setLocaleSelected(true);
              }}
            >
              {(["ru", "en", "de", "sv"] as const).map((code) => (
                <option key={code} value={code}>
                  {languageNames[code]}
                </option>
              ))}
            </select>
            <span aria-hidden="true" className="pill-chevron">▾</span>
          </label>

          <button
            type="button"
            className="staff-icon-btn"
            onClick={() => {
              setDialogOpen(true);
              setRequestStatus("");
              setRequestError("");
            }}
            title={t.employee}
            aria-label={t.employee}
          >
            {/* Иконка консьержа / стойки регистрации как на макете */}
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="9" cy="7" r="3.5" />
              <path d="M3 19c0-3.3 2.7-6 6-6s6 2.7 6 6" />
              <path d="M17 14v5" />
              <path d="M21 14v5" />
              <path d="M17 16.5h4" />
            </svg>
          </button>
        </header>

        {tab === "chat" ? (
          <>
            {/* Область диалога */}
            <div className="chat-feed" ref={feed} aria-live="polite" aria-relevant="additions text">
              {messages.length === 0 ? (
                <div className="welcome-block">
                  <h2>{t.welcome}</h2>
                  <p>{t.welcomeHint}</p>
                  <div className="quick-prompts">
                    {t.prompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => void ask(prompt)}
                        disabled={busy}
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="messages-stack">
                  {messages.map((msg) => (
                    <div key={msg.id} className={`message-row ${msg.role}`}>
                      <div className="bubble">{msg.text}</div>

                      {msg.role === "assistant" && msg.sources && msg.sources.length > 0 && (
                        <details className="source-list">
                          <summary>
                            Источники ({msg.sources.length})
                          </summary>
                          <ul>
                            {msg.sources.map((src, idx) => (
                              <li key={`${msg.id}-src-${idx}`}>
                                <strong>
                                  {src.fileName}
                                  {src.page ? ` · ${t.page} ${src.page}` : ""}
                                </strong>
                              </li>
                            ))}
                          </ul>
                        </details>
                      )}
                    </div>
                  ))}

                  {busy && (
                    <div className="loading-line">
                      <span className="spinner" aria-hidden="true" />
                      <span>{t.loading}</span>
                    </div>
                  )}

                  {error && (
                    <div className="inline-error" role="alert">
                      <span>{error}</span>
                      {lastQuestion && (
                        <button type="button" onClick={() => void ask(lastQuestion, false)}>
                          {t.retry}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="composer-wrap">
              <form className="composer" onSubmit={handleFormSubmit}>
                <textarea
                  rows={1}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={t.placeholder}
                  aria-label={t.placeholder}
                  disabled={busy}
                />
                <button
                  type="submit"
                  className="send-button"
                  disabled={busy || !question.trim()}
                  aria-label={t.send}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
                </button>
              </form>
              <p className="privacy-caption">{llmEnabled ? t.external : t.local}</p>
            </div>
          </>
        ) : (
          /* Вкладка "Модуль для отеля" */
          <div className="library-view">
            <div className="library-header">
              <h2>{t.documents}</h2>
              <p>{t.documentsHint}</p>
            </div>

            <div className="upload-box">
              <input
                ref={fileInput}
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={uploadFile}
                className="sr-only"
                id="doc-upload"
                disabled={uploading}
              />
              <label htmlFor="doc-upload" className="upload-button" aria-disabled={uploading}>
                {uploading ? t.uploading : `+ ${t.upload}`}
              </label>
              <p>{t.supported}</p>
            </div>

            {docsError && (
              <div className="inline-error" role="alert" style={{ marginBottom: 12 }}>
                <span>{docsError}</span>
              </div>
            )}

            {docs.length === 0 ? (
              <p className="empty-docs">{t.emptyDocs}</p>
            ) : (
              <div className="document-list">
                {docs.map((doc) => (
                  <div key={doc.id} className="document-item">
                    <div className="file-icon">
                      {doc.fileName.toLowerCase().endsWith(".pdf") ? "PDF" : "DOCX"}
                    </div>
                    <div className="document-info">
                      <strong title={doc.fileName}>{doc.fileName}</strong>
                      <span>
                        {doc.chunkCount ? `${doc.chunkCount} фрагм.` : "Готов к поиску"}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="delete-button"
                      onClick={() => void removeDocument(doc.id)}
                    >
                      {t.delete}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Модальное окно обращения к сотруднику отеля */}
      {dialogOpen && (
        <div
          className="dialog-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="request-dialog-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDialogOpen(false);
          }}
        >
          <div className="request-dialog">
            <button
              type="button"
              className="dialog-close"
              onClick={() => setDialogOpen(false)}
              aria-label={t.close}
            >
              ×
            </button>
            <h2 id="request-dialog-title">{t.requestTitle}</h2>
            <p className="dialog-hint">{t.requestHint}</p>

            <form onSubmit={submitRequest}>
              <label htmlFor="req-topic">{t.topic}</label>
              <input
                id="req-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                required
              />

              <label htmlFor="req-msg">{t.message}</label>
              <textarea
                id="req-msg"
                rows={4}
                value={requestMessage}
                onChange={(e) => setRequestMessage(e.target.value)}
                required
              />

              <p className="sensitive-note">{t.demoNote}</p>

              {requestError && <p className="form-error">{requestError}</p>}
              {requestStatus && <p className="form-success">{requestStatus}</p>}

              <button type="submit" className="submit-request" disabled={requestBusy}>
                {t.submit}
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}