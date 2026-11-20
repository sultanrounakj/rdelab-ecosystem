import { env as cloudflareEnv } from 'cloudflare:workers';
import type { APIRoute } from 'astro';

export const prerender = false;

const jsonResponse = (body: { error: string } | { response: string }, status: number) => new Response(
  JSON.stringify(body),
  {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  },
);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readGroqApiKey() {
  const runtimeKey = 'GROQ_API_KEY' in cloudflareEnv ? cloudflareEnv.GROQ_API_KEY : undefined;
  const apiKey = typeof runtimeKey === 'string' && runtimeKey.trim()
    ? runtimeKey.trim()
    : import.meta.env.GROQ_API_KEY;
  return typeof apiKey === 'string' && apiKey.trim() ? apiKey.trim() : undefined;
}

export const POST: APIRoute = async ({ request }) => {
  if (!(request.headers.get('content-type') ?? '').toLowerCase().includes('application/json')) {
    return jsonResponse({ error: 'Use JSON to send a chat message.' }, 415);
  }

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

  const messages: Array<{ role: 'user' | 'assistant'; content: string }> = [];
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

  return jsonResponse({ response: message.content.trim() }, 200);
};
