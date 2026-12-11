/**
 * Per-profile Talk chrome — theme + contextual prompt state.
 * Shared aacLibrary still holds the active values for rendering; each KidProfile
 * stores its own copy so adult↔child switches do not bleed dismissals / themes.
 * Offline / no accounts. Fixed 4×4 core is unaffected.
 */

import {
  DEFAULT_CONTEXTUAL_PROMPTS,
  normalizeContextualPrompts,
  type AacContextualPromptState,
} from './aacContextualPrompts'
import type { AacPrefs, AacSensoryTheme } from './aacPresets'
import { AAC_SENSORY_THEME_CYCLE } from './aacPresets'

export type ProfileTalkChrome = {
  sensoryTheme: AacSensoryTheme
  spokenSentenceCount: number
  contextualPrompts: AacContextualPromptState
}

export const DEFAULT_PROFILE_TALK_CHROME: ProfileTalkChrome = {
  sensoryTheme: 'calm-light',
  spokenSentenceCount: 0,
  contextualPrompts: { ...DEFAULT_CONTEXTUAL_PROMPTS },
}

function isSensoryTheme(raw: unknown): raw is AacSensoryTheme {
  return typeof raw === 'string' && (AAC_SENSORY_THEME_CYCLE as string[]).includes(raw)
}

/** Normalize stored / migrated chrome. Invalid theme → calm-light. */
export function normalizeProfileTalkChrome(
  raw?: Partial<ProfileTalkChrome> | null,
  fallback?: Partial<ProfileTalkChrome> | null,
): ProfileTalkChrome {
  const themeRaw = raw?.sensoryTheme ?? fallback?.sensoryTheme
  const countRaw = raw?.spokenSentenceCount ?? fallback?.spokenSentenceCount
  return {
    sensoryTheme: isSensoryTheme(themeRaw) ? themeRaw : DEFAULT_PROFILE_TALK_CHROME.sensoryTheme,
    spokenSentenceCount:
      typeof countRaw === 'number' && Number.isFinite(countRaw)
        ? Math.max(0, Math.floor(countRaw))
        : DEFAULT_PROFILE_TALK_CHROME.spokenSentenceCount,
    contextualPrompts: normalizeContextualPrompts(
      raw?.contextualPrompts ?? fallback?.contextualPrompts ?? DEFAULT_CONTEXTUAL_PROMPTS,
    ),
  }
}

/** Snapshot active library prefs into per-profile chrome. */
export function captureTalkChromeFromPrefs(prefs: AacPrefs): ProfileTalkChrome {
  return normalizeProfileTalkChrome({
    sensoryTheme: prefs.sensoryTheme,
    spokenSentenceCount: prefs.spokenSentenceCount,
    contextualPrompts: prefs.contextualPrompts,
  })
}

/** Apply a profile's chrome onto library prefs (active Talk surface). */
export function applyTalkChromeToPrefs(prefs: AacPrefs, chrome: ProfileTalkChrome): AacPrefs {
  const normalized = normalizeProfileTalkChrome(chrome)
  return {
    ...prefs,
    sensoryTheme: normalized.sensoryTheme,
    spokenSentenceCount: normalized.spokenSentenceCount,
    contextualPrompts: { ...normalized.contextualPrompts },
  }
}

/**
 * Seed missing profile chrome from the shared library prefs (one-time migration).
 * Profiles that already have talkChrome keep their values.
 */
export function migrateProfilesTalkChrome<T extends { talkChrome?: ProfileTalkChrome | null }>(
  profiles: T[],
  libraryPrefs: AacPrefs | null | undefined,
): T[] {
  const seed = libraryPrefs
    ? captureTalkChromeFromPrefs(libraryPrefs)
    : DEFAULT_PROFILE_TALK_CHROME
  return profiles.map((p) => {
    if (p.talkChrome && typeof p.talkChrome === 'object') {
      return { ...p, talkChrome: normalizeProfileTalkChrome(p.talkChrome, seed) }
    }
    return { ...p, talkChrome: { ...seed, contextualPrompts: { ...seed.contextualPrompts } } }
  })
}
