import type { AISettings } from './types'

/** Default DeepSeek profile id for first-run / empty AI config. */
export const DEEPSEEK_DEFAULT_PROFILE_ID = 'deepseek'

/**
 * Seed applied when the user has not configured AI yet.
 * apiKey is an empty-looking placeholder that still matches DeepSeek's sk- prefix
 * so the settings UI can treat it as "needs a real key".
 */
export const DEEPSEEK_AI_SEED: Pick<
  AISettings,
  'baseUrl' | 'apiKey' | 'model' | 'activeProfile' | 'profiles' | 'tasks' | 'fallback'
> = {
  baseUrl: 'https://api.deepseek.com',
  apiKey: 'sk-',
  model: 'deepseek-chat',
  activeProfile: DEEPSEEK_DEFAULT_PROFILE_ID,
  profiles: [
    {
      id: DEEPSEEK_DEFAULT_PROFILE_ID,
      name: 'DeepSeek 深度求索',
      preset: 'deepseek',
      protocol: 'openai',
      baseUrl: 'https://api.deepseek.com',
      apiKey: 'sk-',
      model: 'deepseek-chat'
    }
  ],
  tasks: {},
  fallback: []
}

/** True when AI settings look unused / blank and should receive DEEPSEEK_AI_SEED. */
export function isEmptyAi(ai: Partial<AISettings> | null | undefined): boolean {
  if (!ai) return true
  const profiles = ai.profiles
  const noProfiles = !profiles || profiles.length === 0
  const blankLegacy = !(ai.baseUrl || '').trim() && !(ai.apiKey || '').trim()
  return noProfiles && blankLegacy
}
