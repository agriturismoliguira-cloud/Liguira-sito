// Worker del sito Li Guira: /api/chat va all'assistente, tutto il resto sono i file in public/.
import { handleChat } from './chat.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/chat') return handleChat(request, env);
    return env.ASSETS.fetch(request);
  },
};
