import type { APIRoute } from 'astro';
import { POST as handleAiChat } from './ai-chat';

export const prerender = false;
export const POST: APIRoute = handleAiChat;
