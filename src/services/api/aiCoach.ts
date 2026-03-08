/**
 * AI Coach API placeholder.
 * TODO: Integrate OpenAI API for chat.
 */

import type { ServiceResult } from '../../types';

export interface AICoachReply {
  reply: string;
}

export const aiCoachApi = {
  sendMessage: async (message: string): Promise<ServiceResult<AICoachReply>> => {
    // TODO: Call OpenAI API
    return {
      success: true,
      data: { reply: 'This is a placeholder response from your AI coach.' },
    };
  },
};
