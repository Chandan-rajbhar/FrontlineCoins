import { handleCoinGenerationWebRequest } from '../../server/cloudflareCoinService.mjs';

export async function onRequest(context) {
  return handleCoinGenerationWebRequest(context.request, context.env);
}
