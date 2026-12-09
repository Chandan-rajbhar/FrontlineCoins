import type { Connect } from 'vite';

export function buildGroqCoinPrompt(specs: Record<string, unknown>): string;
export function generateCoinWithGroq(
  specs: Record<string, unknown>,
  env?: Record<string, string | undefined>
): Promise<{ imageUrl: string; prompt: string; model: string }>;
export function createGroqCoinMiddleware(
  env?: Record<string, string | undefined>
): Connect.NextHandleFunction;
