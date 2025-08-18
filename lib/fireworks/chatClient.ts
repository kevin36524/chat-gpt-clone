import OpenAI from 'openai';

export const fireworksAI = new OpenAI({
  apiKey: process.env.FIREWORKS_API_KEY,
  baseURL: 'https://api.fireworks.ai/inference/v1'
});

export const MODELS = {
  CHAT_PRIMARY: 'accounts/fireworks/models/llama-v3p3-70b-instruct',
  CHAT_FAST: 'accounts/fireworks/models/llama-v3p1-8b-instruct',
  CODE_GEN: 'accounts/fireworks/models/deepseek-coder-v2-lite-instruct',
  FUNCTION_CALL: 'accounts/fireworks/models/firefunction-v2'
} as const;