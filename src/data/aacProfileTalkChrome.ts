/**
 * Per-profile Talk chrome — theme, symbol display, + contextual prompt state.
 * Shared aacLibrary still holds the active values for rendering; each KidProfile
 * stores its own copy so adult↔child switches do not bleed dismissals / themes /
 * symbol vs text mode. Offline / no accounts. Fixed 4×4 core is unaffected.
 */

import {
  DEFAULT_CONTEXTUAL_PROMPTS,
  normalizeContextualPrompts,
  type AacContextualPromptState,
} from './aacContextualPrompts'
import type { AacPrefs, AacSensoryTheme, AacSymbolDisplay } from './aacPresets'
import { AAC_SENSORY_THEME_CYCLE } from './aacPresets'

const SYMBOL_DISPLAYS: AacSymbolDisplay[] = ['cartoon', 'photos', 'text']

export type ProfileTalkChrome = {
  sensoryTheme: AacSensoryTheme
  /** Cartoon / photos / text — isolated per profile (migrated from global prefs). */
  symbolDisplay: AacSymbolDisplay
  spokenSentenceCount: number
  contextualPrompts: AacContextualPromptState
}

export const DEFAULT_PROFILE_TALK_CHROME: ProfileTalkChrome = {
  sensoryTheme: 'calm-light',
  symbolDisplay: 'cartoon',
  spokenSentenceCount: 0,
  contextualPrompts: { ...DEFAULT_CONTEXTUAL_PROMPTS },
}

function isSensoryTheme(raw: unknown): raw is AacSensoryTheme {
  return typeof raw === 'string' && (AAC_SENSORY_THEME_CYCLE as string[]).includes(raw)
}

function isSymbolDisplay(raw: unknown): raw is AacSymbolDisplay {
  return typeof raw === 'string' && (SYMBOL_DISPLAYS as string[]).includes(raw)
}

/** Normalize stored / migrated chrome. Invalid theme → calm-light; display → cartoon. */
export function normalizeProfileTalkChrome(
  raw?: Partial<ProfileTalkChrome> | null,
  fallback?: Partial<ProfileTalkChrome> | null,
): ProfileTalkChrome {
  const themeRaw = raw?.sensoryTheme ?? fallback?.sensoryTheme
  const displayRaw = raw?.symbolDisplay ?? fallback?.symbolDisplay
  const countRaw = raw?.spokenSentenceCount ?? fallback?.spokenSentenceCount
  return {
    sensoryTheme: isSensoryTheme(themeRaw) ? themeRaw : DEFAULT_PROFILE_TALK_CHROME.sensoryTheme,
    symbolDisplay: isSymbolDisplay(displayRaw)
      ? displayRaw
      : DEFAULT_PROFILE_TALK_CHROME.symbolDisplay,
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
    symbolDisplay: prefs.symbolDisplay,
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
    symbolDisplay: normalized.symbolDisplay,
    spokenSentenceCount: normalized.spokenSentenceCount,
    contextualPrompts: { ...normalized.contextualPrompts },
  }
}

/**
 * Seed missing profile chrome from the shared library prefs (one-time migration).
 * Profiles that already have talkChrome keep their values.
 */
export function migrateProfilesTalkChrome<
  T extends { talkChrome?: Partial<ProfileTalkChrome> | null },
>(profiles: T[], libraryPrefs: AacPrefs | null | undefined): T[] {
  const seed = libraryPrefs
    ? captureTalkChromeFromPrefs(libraryPrefs)
    : DEFAULT_PROFILE_TALK_CHROME
  return profiles.map((p) => {
    if (p.talkChrome && typeof p.talkChrome === 'object') {
      return { ...p, talkChrome: normalizeProfileTalkChrome(p.talkChrome, seed) }
    }
    return {
      ...p,
      talkChrome: {
        ...seed,
        contextualPrompts: { ...seed.contextualPrompts },
      },
    }
  })
}
