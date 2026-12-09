import { handleCoinGenerationWebRequest } from '../../server/cloudflareCoinService.mjs';

export default async function handler(request) {
  return handleCoinGenerationWebRequest(request, process.env);
}
