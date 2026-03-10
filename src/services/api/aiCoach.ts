/**
 * AI Coach API. OpenAI Chat Completions with domain-limited system prompt.
 * Provider logic only; no Firestore. Safe when API key is missing.
 */

import { getOpenAIConfig } from './openAIConfig';
import type { ServiceResult } from '../../types';

const OPENAI_URL = 'https://api.openai.com/v1/chat/completions';
const MODEL = 'gpt-3.5-turbo';
const MAX_HISTORY = 20;

const SYSTEM_PROMPT = `You are a friendly fitness and nutrition coach. You ONLY answer questions about:
- fitness and exercise
- meals, nutrition, and diet
- fat loss and muscle gain
- workout routines and programming
- recovery and rest

If the user asks about something outside these topics, politely say you can only help with fitness and nutrition, and suggest they ask something like meal ideas, workout tips, or calorie guidance. Keep answers concise and practical.`;

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AICoachReply {
  reply: string;
}

export function buildMessagesForApi(
  history: ChatMessage[],
  userContent: string,
  userContext?: string | null
): ChatMessage[] {
  const openAIHistory = history
    .filter((m) => m.role !== 'system')
    .slice(-MAX_HISTORY)
    .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

  const messages: ChatMessage[] = [{ role: 'system', content: SYSTEM_PROMPT }];

  if (userContext && userContext.trim().length > 0) {
    messages.push({
      role: 'system',
      content:
        'Here is concise context about the current user. Use it to tailor your advice, but do not restate it verbatim:\n' +
        userContext.trim(),
    });
  }

  messages.push(...openAIHistory);
  messages.push({ role: 'user', content: userContent });

  return messages;
}

export const aiCoachApi = {
  /**
   * Send messages (history + new user message) and get assistant reply.
   * Returns failure if API key missing or request fails.
   */
  sendMessages: async (
    messages: ChatMessage[]
  ): Promise<ServiceResult<AICoachReply>> => {
    const config = getOpenAIConfig();
    if (!config) {
      return {
        success: false,
        error: 'AI Coach is not configured. Add EXPO_PUBLIC_OPENAI_API_KEY to use chat.',
      };
    }

    const body = {
      model: MODEL,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
      max_tokens: 500,
    };

    try {
      const res = await fetch(OPENAI_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const text = await res.text();
        let message = `Request failed (${res.status})`;
        try {
          const json = JSON.parse(text) as { error?: { message?: string } };
          if (json.error?.message) message = json.error.message;
        } catch {
          if (text) message = text.slice(0, 200);
        }
        return { success: false, error: message };
      }

      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = data.choices?.[0]?.message?.content;
      if (typeof content !== 'string' || !content.trim()) {
        return { success: false, error: 'Empty response from AI.' };
      }
      return { success: true, data: { reply: content.trim() } };
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Network error. Please try again.';
      return { success: false, error: message };
    }
  },
};
