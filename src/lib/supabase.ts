import { createBrowserClient, createServerClient, parseCookieHeader } from '@supabase/ssr';
import type { APIContext } from 'astro';
import type { Database } from '../types/supabase';

const SUPABASE_REQUEST_TIMEOUT_MS = 15_000;

interface SupabaseEnvironment {
  PUBLIC_SUPABASE_URL?: string;
  PUBLIC_SUPABASE_ANON_KEY?: string;
}

const fetchWithTimeout: typeof fetch = async (input, init) => {
  const controller = new AbortController();
  const requestSignal = init?.signal ?? (input instanceof Request ? input.signal : undefined);
  const abortFromRequest = () => controller.abort();

  if (requestSignal?.aborted) {
    abortFromRequest();
  } else {
    requestSignal?.addEventListener('abort', abortFromRequest, { once: true });
  }

  const timeoutId = setTimeout(abortFromRequest, SUPABASE_REQUEST_TIMEOUT_MS);
  const cleanup = () => {
    clearTimeout(timeoutId);
    requestSignal?.removeEventListener('abort', abortFromRequest);
  };

  let response: Response;
  try {
    response = await fetch(input, { ...init, signal: controller.signal });
  } catch (error) {
    cleanup();
    throw error;
  }

  if (!response.body) {
    cleanup();
    return response;
  }

  const reader = response.body.getReader();
  const body = new ReadableStream<Uint8Array>({
    async pull(streamController) {
      try {
        const { done, value } = await reader.read();
        if (done) {
          cleanup();
          streamController.close();
        } else {
          streamController.enqueue(value);
        }
      } catch (error) {
        cleanup();
        streamController.error(error);
      }
    },
    async cancel(reason) {
      cleanup();
      await reader.cancel(reason);
    },
  });

  return new Response(body, response);
};

function getSupabaseCredentials(runtimeEnv?: SupabaseEnvironment) {
  const browserConfig = typeof document === 'undefined' ? undefined : document.body?.dataset;
  const url = runtimeEnv?.PUBLIC_SUPABASE_URL
    || import.meta.env.PUBLIC_SUPABASE_URL
    || browserConfig?.supabaseUrl;
  const anonKey = runtimeEnv?.PUBLIC_SUPABASE_ANON_KEY
    || import.meta.env.PUBLIC_SUPABASE_ANON_KEY
    || browserConfig?.supabaseAnonKey;

  if (!url || !anonKey) {
    throw new Error('Missing PUBLIC_SUPABASE_URL or PUBLIC_SUPABASE_ANON_KEY environment variable.');
  }

  return { url, anonKey };
}

export function getBrowserClient() {
  const { url, anonKey } = getSupabaseCredentials();
  return createBrowserClient<Database>(url, anonKey, {
    global: { fetch: fetchWithTimeout },
  });
}

export function getServerClient(
  request: Request,
  cookies: APIContext['cookies'],
  responseHeaders?: Record<string, string>,
  runtimeEnv?: SupabaseEnvironment,
) {
  const { url, anonKey } = getSupabaseCredentials(runtimeEnv);

  return createServerClient<Database>(url, anonKey, {
    global: { fetch: fetchWithTimeout },
    cookies: {
      getAll: () => parseCookieHeader(request.headers.get('cookie') ?? ''),
      setAll: (cookiesToSet, headers) => {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookies.set(name, value, options);
        });

        if (responseHeaders) {
          Object.assign(responseHeaders, headers);
        }
      },
    },
  });
}
