import { env as cloudflareEnv } from 'cloudflare:workers';
import type { APIRoute, APIContext } from 'astro';
import { getServerClient } from '../../lib/supabase';

export const prerender = false;

type ChatMessage = { role: 'user' | 'assistant'; content: string };
type AuthenticatedClient = {
  supabase: ReturnType<typeof getServerClient>;
  userId: string;
};

const jsonResponse = (
  body: { error: string } | { response: string } | { messages: ChatMessage[] },
  status: number,
) => new Response(
  JSON.stringify(body),
  {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'private, no-store, max-age=0',
    },
  },
);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function authenticate(context: APIContext): Promise<AuthenticatedClient | Response> {
  let supabase: ReturnType<typeof getServerClient>;
  try {
    supabase = getServerClient(context.request, context.cookies, undefined, cloudflareEnv);
  } catch (error) {
    console.error('Unable to initialize AI chat authentication:', error);
    return jsonResponse({ error: 'Chat is temporarily unavailable. Please try again shortly.' }, 503);
  }

  try {
    const { data, error } = await supabase.auth.getUser();
    if (error && error.status !== 401 && error.name !== 'AuthSessionMissingError') {
      console.error('Unable to verify AI chat session:', error);
      return jsonResponse({ error: 'Chat is temporarily unavailable. Please try again shortly.' }, 503);
    }
    if (!data.user) {
      return jsonResponse({ error: 'Sign in to use AI Mates.' }, 401);
    }

    return { supabase, userId: data.user.id };
  } catch (error) {
    console.error('AI chat session verification failed:', error);
    return jsonResponse({ error: 'Chat is temporarily unavailable. Please try again shortly.' }, 503);
  }
}

function readGroqApiKey() {
  const runtimeKey = 'GROQ_API_KEY' in cloudflareEnv ? cloudflareEnv.GROQ_API_KEY : undefined;
  const apiKey = typeof runtimeKey === 'string' && runtimeKey.trim()
    ? runtimeKey.trim()
    : import.meta.env.GROQ_API_KEY;
  return typeof apiKey === 'string' && apiKey.trim() ? apiKey.trim() : undefined;
}

export const GET: APIRoute = async (context) => {
  const persona = new URL(context.request.url).searchParams.get('persona');
  if (persona !== 'Aria' && persona !== 'Leo') {
    return jsonResponse({ error: 'Choose either Aria or Leo.' }, 400);
  }

  const auth = await authenticate(context);
  if (auth instanceof Response) return auth;

  try {
    const { data, error } = await auth.supabase
      .from('ai_chats')
      .select('role, content')
      .eq('user_id', auth.userId)
      .eq('persona', persona)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) {
      console.error('Failed to fetch AI chat history:', error);
      return jsonResponse({ error: 'Saved chat history could not be loaded. Please try again.' }, 500);
    }

    const messages = data
      .filter((message): message is typeof message & ChatMessage =>
        (message.role === 'user' || message.role === 'assistant')
        && typeof message.content === 'string'
        && message.content.trim().length > 0)
      .reverse()
      .map((message) => ({ role: message.role, content: message.content }));

    return jsonResponse({ messages }, 200);
  } catch (error) {
    console.error('AI chat history request failed:', error);
    return jsonResponse({ error: 'Saved chat history could not be loaded. Please try again.' }, 500);
  }
};

export const POST: APIRoute = async (context) => {
  const { request } = context;
  if (!(request.headers.get('content-type') ?? '').toLowerCase().includes('application/json')) {
    return jsonResponse({ error: 'Use JSON to send a chat message.' }, 415);
  }

  const auth = await authenticate(context);
  if (auth instanceof Response) return auth;

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: 'Request body could not be parsed.' }, 400);
  }

  if (!isRecord(payload) || !Array.isArray(payload.messages)) {
    return jsonResponse({ error: 'A message history and persona are required.' }, 400);
  }

  const persona = payload.persona;
  if (persona !== 'Aria' && persona !== 'Leo') {
    return jsonResponse({ error: 'Choose either Aria or Leo.' }, 400);
  }

  if (payload.messages.length === 0 || payload.messages.length > 30) {
    return jsonResponse({ error: 'Send between 1 and 30 chat messages.' }, 400);
  }

  const messages: ChatMessage[] = [];
  let totalCharacters = 0;
  for (const item of payload.messages) {
    if (
      !isRecord(item)
      || (item.role !== 'user' && item.role !== 'assistant')
      || typeof item.content !== 'string'
    ) {
      return jsonResponse({ error: 'Chat messages must have a user or assistant role and text content.' }, 400);
    }

    const content = item.content.trim();
    if (!content || content.length > 4000) {
      return jsonResponse({ error: 'Each chat message must contain 1 to 4,000 characters.' }, 400);
    }

    totalCharacters += content.length;
    if (totalCharacters > 16000) {
      return jsonResponse({ error: 'Chat history is too long. Start a new conversation.' }, 400);
    }

    messages.push({ role: item.role, content });
  }

  const userMessage = messages[messages.length - 1];
  if (userMessage.role !== 'user') {
    return jsonResponse({ error: 'The latest chat message must be from you.' }, 400);
  }

  const apiKey = readGroqApiKey();
  if (!apiKey) {
    console.error('Groq chat is unavailable because GROQ_API_KEY is not configured.');
    return jsonResponse({ error: 'The chat service is not configured yet. Please try again later.' }, 503);
  }

  const systemPrompt = persona === 'Aria'
    ? 'You are Aria, a caring, empathetic female AI friend. Talk to the user like a close friend, be supportive, and use casual language.'
    : 'You are Leo, a protective, funny male AI friend. Talk to the user like a brother, use humor, and be encouraging.';

  let upstreamResponse: Response;
  try {
    upstreamResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama3-8b-8192',
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
      }),
      signal: AbortSignal.timeout(25_000),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      return jsonResponse({ error: 'The chat service took too long to respond. Please try again.' }, 504);
    }
    console.error('Groq chat request failed:', error);
    return jsonResponse({ error: 'The chat service could not be reached. Please try again.' }, 502);
  }

  if (!upstreamResponse.ok) {
    console.error(`Groq chat returned HTTP ${upstreamResponse.status}.`);
    if (upstreamResponse.status === 429) {
      return jsonResponse({ error: 'The chat service is busy. Please wait a moment and try again.' }, 429);
    }
    return jsonResponse({ error: 'The chat service could not complete your request. Please try again.' }, 502);
  }

  let result: unknown;
  try {
    result = await upstreamResponse.json();
  } catch {
    console.error('Groq chat returned an invalid JSON response.');
    return jsonResponse({ error: 'The chat service returned an invalid response. Please try again.' }, 502);
  }

  const firstChoice = isRecord(result) && Array.isArray(result.choices) ? result.choices[0] : null;
  const message = isRecord(firstChoice) && isRecord(firstChoice.message) ? firstChoice.message : null;
  if (!message || typeof message.content !== 'string' || !message.content.trim()) {
    console.error('Groq chat response did not contain assistant text.');
    return jsonResponse({ error: 'The chat service returned an empty response. Please try again.' }, 502);
  }

  const assistantMessage = message.content.trim();
  const assistantCreatedAt = new Date();
  const userCreatedAt = new Date(assistantCreatedAt.getTime() - 1);
  try {
    const { error } = await auth.supabase.from('ai_chats').insert([
      {
        user_id: auth.userId,
        persona,
        role: 'user',
        content: userMessage.content,
        created_at: userCreatedAt.toISOString(),
      },
      {
        user_id: auth.userId,
        persona,
        role: 'assistant',
        content: assistantMessage,
        created_at: assistantCreatedAt.toISOString(),
      },
    ]);

    if (error) {
      console.error('Failed to save AI chat messages:', error);
      return jsonResponse({ error: 'Your response could not be saved. Please try again.' }, 500);
    }
  } catch (error) {
    console.error('AI chat message persistence failed:', error);
    return jsonResponse({ error: 'Your response could not be saved. Please try again.' }, 500);
  }

  return jsonResponse({ response: assistantMessage }, 200);
};
