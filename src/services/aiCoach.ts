// Backward-compatible wrapper so existing code using aiCoachService.sendMessage().reply still works.
import { aiCoachApi, buildMessagesForApi } from './api/aiCoach';

export const aiCoachService = {
  sendMessage: async (message: string) => {
    const result = await aiCoachApi.sendMessages(buildMessagesForApi([], message));
    if (!result.success) return { reply: result.error };
    return { reply: result.data.reply };
  },
};
