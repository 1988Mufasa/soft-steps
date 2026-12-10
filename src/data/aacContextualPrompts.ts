/**
 * Contextual prompts — not onboarding steps.
 * After the user has spoken a few sentences, surface each tip once;
 * dismissal is permanent (local prefs). Offline / no accounts.
 */

/** Spoken-sentence threshold before any contextual prompt may appear. */
export const CONTEXTUAL_PROMPT_SENTENCE_THRESHOLD = 3

export const AAC_CONTEXTUAL_PROMPT_IDS = [
  'guidedAccess',
  'personalization',
  'tuningAccess',
] as const

export type AacContextualPromptId = (typeof AAC_CONTEXTUAL_PROMPT_IDS)[number]

export type AacContextualPromptState = {
  guidedAccessDismissed: boolean
  personalizationDismissed: boolean
  tuningAccessDismissed: boolean
  /** First padlock tap already showed the Guided Access sheet (even if not dismissed via X). */
  guidedAccessShown: boolean
}

export const DEFAULT_CONTEXTUAL_PROMPTS: AacContextualPromptState = {
  guidedAccessDismissed: false,
  personalizationDismissed: false,
  tuningAccessDismissed: false,
  guidedAccessShown: false,
}

export function normalizeContextualPrompts(
  raw: Partial<AacContextualPromptState> | null | undefined,
): AacContextualPromptState {
  return {
    guidedAccessDismissed: Boolean(raw?.guidedAccessDismissed),
    personalizationDismissed: Boolean(raw?.personalizationDismissed),
    tuningAccessDismissed: Boolean(raw?.tuningAccessDismissed),
    guidedAccessShown: Boolean(raw?.guidedAccessShown),
  }
}

export function shouldOfferContextualPrompts(spokenSentenceCount: number): boolean {
  return spokenSentenceCount >= CONTEXTUAL_PROMPT_SENTENCE_THRESHOLD
}

export function shouldShowGuidedAccessPrompt(
  spokenSentenceCount: number,
  prompts: AacContextualPromptState,
): boolean {
  return (
    shouldOfferContextualPrompts(spokenSentenceCount) &&
    !prompts.guidedAccessDismissed &&
    !prompts.guidedAccessShown
  )
}

export function shouldShowPersonalizationPrompt(
  spokenSentenceCount: number,
  prompts: AacContextualPromptState,
): boolean {
  return (
    shouldOfferContextualPrompts(spokenSentenceCount) && !prompts.personalizationDismissed
  )
}

export function shouldShowTuningAccessPrompt(
  spokenSentenceCount: number,
  prompts: AacContextualPromptState,
): boolean {
  return shouldOfferContextualPrompts(spokenSentenceCount) && !prompts.tuningAccessDismissed
}
