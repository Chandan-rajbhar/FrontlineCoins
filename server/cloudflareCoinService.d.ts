import type { Connect } from 'vite';

export function validateSpecsOnServer(specs: Record<string, unknown>): string[];
export function buildDeterministicCoinPrompt(specs: Record<string, unknown>): string;
export function generateCoinWithCloudflare(
  specs: Record<string, unknown>,
  env?: Record<string, string | undefined>
): Promise<{ imageUrl: string; mimeType: string; prompt: string; model: string }>;
export function createCloudflareCoinMiddleware(
  env?: Record<string, string | undefined>
): Connect.NextHandleFunction;
