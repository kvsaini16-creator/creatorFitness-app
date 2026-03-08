// Backward-compatible wrapper so existing code using aiCoachService.sendMessage().reply still works.
import { aiCoachApi } from './api/aiCoach';

export const aiCoachService = {
  sendMessage: async (message: string) => {
    const result = await aiCoachApi.sendMessage(message);
    if (!result.success) return { reply: result.error };
    return { reply: result.data.reply };
  },
};
