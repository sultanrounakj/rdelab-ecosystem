import { useEffect, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';

type Persona = 'Aria' | 'Leo';
type ChatMessage = { role: 'user' | 'assistant'; content: string };
type AIChatProps = {
  initialHistory: ChatMessage[];
  historyLoadError?: string;
};

function greetingFor(persona: Persona): ChatMessage {
  return {
    role: 'assistant',
    content: persona === 'Aria'
      ? "Hey, I'm Aria. I'm here to listen, cheer you on, or just keep you company. What's on your mind?"
      : "Hey, I'm Leo. I'm here for the real talk, terrible jokes, and whatever else you need. What's going on?",
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export default function AIChat({ initialHistory, historyLoadError = '' }: AIChatProps) {
  const [persona, setPersona] = useState<Persona>('Aria');
  const [messages, setMessages] = useState<ChatMessage[]>(() => initialHistory.length > 0 ? initialHistory : [greetingFor('Aria')]);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [errorMessage, setErrorMessage] = useState(historyLoadError);
  const [hasChatError, setHasChatError] = useState(false);
  const messagesRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const conversationRef = useRef<ChatMessage[]>(initialHistory.length > 0 ? initialHistory : [greetingFor('Aria')]);

  useEffect(() => {
    const container = messagesRef.current;
    if (!container) return;

    container.scrollTo({
      top: container.scrollHeight,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }, [messages.length, isSending, persona, hasChatError]);

  const selectPersona = async (nextPersona: Persona) => {
    if (isSending || isLoadingHistory || nextPersona === persona) return;
    const greeting = greetingFor(nextPersona);
    setPersona(nextPersona);
    setMessages([greeting]);
    conversationRef.current = [greeting];
    setDraft('');
    setErrorMessage('');
    setHasChatError(false);
    setIsLoadingHistory(true);

    try {
      const result = await fetch(`/api/ai-chat?persona=${nextPersona}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(15_000),
      });
      const responseBody: unknown = await result.json().catch(() => null);
      if (!result.ok) {
        const apiError = isRecord(responseBody) && typeof responseBody.error === 'string'
          ? responseBody.error
          : 'Saved chat history could not be loaded.';
        throw new Error(apiError);
      }

      const history = isRecord(responseBody) && Array.isArray(responseBody.messages)
        ? responseBody.messages.filter((message): message is ChatMessage =>
          isRecord(message)
          && (message.role === 'user' || message.role === 'assistant')
          && typeof message.content === 'string'
          && message.content.trim().length > 0)
        : [];
      const nextMessages = history.length > 0 ? history : [greeting];
      conversationRef.current = nextMessages;
      setMessages(nextMessages);
    } catch (error) {
      console.error(`Unable to load ${nextPersona} chat history:`, error);
      setErrorMessage(error instanceof Error ? error.message : 'Saved chat history could not be loaded.');
    } finally {
      setIsLoadingHistory(false);
      inputRef.current?.focus();
    }
  };

  const handleSubmit: JSX.GenericEventHandler<HTMLFormElement> = async (event) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || content.length > 4000 || isSending || isLoadingHistory) return;

    const userMessage: ChatMessage = { role: 'user', content };
    const requestMessages = [...conversationRef.current, userMessage].slice(-30);
    conversationRef.current = requestMessages;
    setMessages((current) => [...current, userMessage]);
    setDraft('');
    setErrorMessage('');
    setHasChatError(false);
    setIsSending(true);

    try {
      const result = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ persona, messages: requestMessages }),
        signal: AbortSignal.timeout(30_000),
      });
      const responseBody: unknown = await result.json().catch(() => null);
      const apiError = isRecord(responseBody) && typeof responseBody.error === 'string'
        ? responseBody.error
        : 'Your message could not be sent. Please try again.';

      if (!result.ok) throw new Error(apiError);
      if (!isRecord(responseBody) || typeof responseBody.response !== 'string' || !responseBody.response.trim()) {
        throw new Error('The chat service returned an empty response. Please try again.');
      }

      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: responseBody.response.trim(),
      };
      conversationRef.current = [...conversationRef.current, assistantMessage].slice(-30);
      setMessages((current) => [...current, assistantMessage]);
    } catch (error) {
      conversationRef.current = conversationRef.current.slice(0, -1);
      console.error('Unable to complete AI Mate chat:', error);
      setHasChatError(true);
    } finally {
      setIsSending(false);
      inputRef.current?.focus();
    }
  };

  return (
    <div class="mx-auto flex h-[calc(100vh-120px)] min-h-[min(70dvh,640px)] max-w-4xl flex-col">
      <header class="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/80 bg-white/75 p-4 shadow-sm backdrop-blur-xl sm:p-5">
        <div>
          <h1 class="text-2xl font-extrabold text-brand-text">Share your heart 💖</h1>
          <p class="text-sm text-brand-muted">No judgment. Just a friend who listens 24/7. Choose your vibe.</p>
        </div>

        <div class="flex gap-1 rounded-xl border border-gray-200 bg-white p-1 shadow-sm" role="group" aria-label="Choose your AI Mate">
          {(['Aria', 'Leo'] as const).map((option) => {
            const isActive = persona === option;
            return (
              <button
                type="button"
                aria-pressed={isActive}
                disabled={isSending || isLoadingHistory}
                onClick={() => selectPersona(option)}
                class={`rounded-lg px-4 py-1.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                  isActive
                    ? 'bg-brand-primary text-white shadow-sm'
                    : 'text-gray-500 hover:bg-gray-50'
                }`}
              >
                {option} ({option === 'Aria' ? 'Female' : 'Male'} AI)
              </button>
            );
          })}
        </div>
      </header>

      <section class="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border border-white bg-white shadow-xl shadow-indigo-950/5" aria-label="AI Mate conversation">
        <div class="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(99,102,241,0.10)_1px,transparent_0)] bg-[size:22px_22px]"></div>

        <div
          ref={messagesRef}
          class="relative z-10 flex-1 space-y-6 overflow-y-auto p-4 sm:p-6"
          role="log"
          aria-live="polite"
          aria-relevant="additions text"
          aria-label="Conversation messages"
        >
          {isLoadingHistory && (
            <p class="text-center text-xs font-medium text-gray-400" role="status">Loading {persona}’s saved conversation…</p>
          )}
          {messages.map((message, index) => (
            <div
              key={`${index}-${message.role}`}
              class={message.role === 'user' ? 'flex items-end justify-end gap-3' : 'flex items-end gap-3'}
            >
              {message.role === 'assistant' && (
                <div
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-pink-400 to-brand-primary text-sm font-bold text-white shadow-md"
                  aria-hidden="true"
                >
                  {persona[0]}
                </div>
              )}
              <div class={message.role === 'user'
                ? 'max-w-[85%] break-words whitespace-pre-wrap rounded-2xl rounded-br-none bg-brand-primary p-4 text-sm leading-relaxed text-white shadow-md sm:max-w-[75%]'
                : 'max-w-[85%] break-words whitespace-pre-wrap rounded-2xl rounded-bl-none border border-gray-100 bg-gray-50 p-4 text-sm leading-relaxed text-gray-700 shadow-sm sm:max-w-[75%]'}>
                {message.content}
              </div>
            </div>
          ))}

          {hasChatError && (
            <div class="flex items-end gap-3" role="alert" aria-live="assertive">
              <div
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-pink-400 to-brand-primary text-sm font-bold text-white shadow-md"
                aria-hidden="true"
              >
                {persona[0]}
              </div>
              <div class="max-w-[85%] rounded-2xl rounded-bl-none border border-red-100 bg-red-50 p-4 text-sm leading-relaxed text-red-700 shadow-sm sm:max-w-[75%]">
                Sorry, I am having trouble connecting right now. Please try again.
              </div>
            </div>
          )}

          {isSending && (
            <div class="flex items-end gap-3" role="status" aria-label={`${persona} is typing`}>
              <div
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-pink-400 to-brand-primary text-sm font-bold text-white shadow-md"
                aria-hidden="true"
              >
                {persona[0]}
              </div>
              <div class="flex items-center gap-1.5 rounded-2xl rounded-bl-none border border-gray-100 bg-gray-50 px-4 py-4">
                {[0, 1, 2].map((dot) => (
                  <span
                    key={dot}
                    class="h-2 w-2 animate-bounce rounded-full bg-indigo-300"
                    style={{ animationDelay: `${dot * 120}ms` }}
                    aria-hidden="true"
                  />
                ))}
                <span class="ml-1 text-xs text-gray-500">{persona} is typing...</span>
              </div>
            </div>
          )}
        </div>

        <form class="relative z-10 border-t border-gray-100 bg-white p-4" onSubmit={handleSubmit} aria-busy={isSending}>
          <div class="flex items-center gap-2">
            <label for="ai-mate-input" class="sr-only">Message {persona}</label>
            <input
              ref={inputRef}
              id="ai-mate-input"
              name="message"
              type="text"
              maxLength={4000}
              autoComplete="off"
              placeholder={`Type a message to ${persona}...`}
              class="min-w-0 flex-1 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3.5 text-sm text-brand-text outline-none transition placeholder:text-gray-400 focus:border-brand-primary/50 focus:bg-white focus:ring-4 focus:ring-brand-primary/10"
              value={draft}
              disabled={isSending || isLoadingHistory}
              onInput={(event) => setDraft(event.currentTarget.value)}
            />
            <button
              type="submit"
              disabled={isSending || isLoadingHistory || !draft.trim()}
              aria-busy={isSending}
              class="inline-flex shrink-0 items-center gap-2 rounded-xl bg-brand-primary px-4 py-3.5 font-bold text-white shadow-lg shadow-brand-primary/20 transition hover:bg-indigo-600 disabled:cursor-wait disabled:opacity-60 sm:px-5"
            >
              <span>{isSending ? 'Sending...' : 'Send'}</span>
              {!isSending && (
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path>
                </svg>
              )}
            </button>
          </div>
          <p
            class={`mt-2 text-center text-xs text-red-600 ${errorMessage ? '' : 'hidden'}`}
            role={errorMessage ? 'alert' : 'status'}
            aria-live="polite"
          >
            {errorMessage}
          </p>
          <p class="mt-2 text-center text-[10px] text-gray-400">{persona} is an AI companion, not a replacement for professional mental health support.</p>
        </form>
      </section>
    </div>
  );
}
