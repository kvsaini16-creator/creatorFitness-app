/**
 * OpenAI config for AI Coach. Optional: if not set, chat returns a friendly error.
 * For production, use a backend proxy so the API key is not in the client.
 */
const ENV = typeof process !== 'undefined' ? process.env : ({} as NodeJS.Process['env']);

export function getOpenAIConfig(): { apiKey: string } | null {
  const apiKey = ENV.EXPO_PUBLIC_OPENAI_API_KEY;
  if (!apiKey || !apiKey.trim()) return null;
  return { apiKey: apiKey.trim() };
}

export function isOpenAIConfigured(): boolean {
  return getOpenAIConfig() !== null;
}
