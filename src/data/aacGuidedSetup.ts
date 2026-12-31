/**
 * Caregiver / SLP guided setup checklist — persisted per profile, on-device only.
 */

export type GuidedSetupStepId =
  | 'device-passcode'
  | 'customize-board'
  | 'export-backup'
  | 'ios-screen-time'
  | 'ios-guided-access'
  | 'android-pinning'
  | 'mdm-schools'

export type GuidedSetupStep = {
  id: GuidedSetupStepId
  title: string
  blurb: string
  /** Optional deep-link hint for UI buttons */
  action?: 'edit-mode' | 'backup' | 'guided-access' | 'os-docs'
}

export const GUIDED_SETUP_STEPS: GuidedSetupStep[] = [
  {
    id: 'device-passcode',
    title: 'Set a device passcode',
    blurb:
      'Turn on a passcode, PIN, or pattern for this tablet or phone (iPad: Settings → Face ID & Passcode; Android: Settings → Security → Screen lock). The device passcode keeps other people out when the screen is off. Soft Steps cannot set or check it for you.',
    action: 'os-docs',
  },
  {
    id: 'customize-board',
    title: 'Customize the first board',
    blurb:
      'Open Edit Mode (math gate) or the AAC editor to add a photo word, theme, or mask that fits this communicator.',
    action: 'edit-mode',
  },
  {
    id: 'export-backup',
    title: 'Export the first backup file',
    blurb:
      'Grown-ups → Backup & restore. Save an encrypted backup somewhere safe (Files, AirDrop, USB, or your own Drive folder). Soft Steps never uploads it.',
    action: 'backup',
  },
  {
    id: 'ios-screen-time',
    title: 'Enable iPad Screen Time restrictions',
    blurb:
      'Settings → Screen Time → Content & Privacy Restrictions. Set Passcode Changes and Account Changes to Don’t Allow, behind a separate Screen Time passcode. This hides some erase options but does not prevent every reset — menus vary by iOS version.',
    action: 'os-docs',
  },
  {
    id: 'ios-guided-access',
    title: 'Enable Guided Access',
    blurb:
      'Settings → Accessibility → Guided Access → On. Open Soft Steps on Talk, then triple-click to lock. Set a Guided Access passcode. Soft Steps’ math/PIN gate is only a soft deterrent.',
    action: 'guided-access',
  },
  {
    id: 'android-pinning',
    title: 'Android screen pinning / kiosk',
    blurb:
      'Turn on App pinning / Screen pinning, require the device PIN to unpin, pin Soft Steps, and use Lock-to-Talk. For stronger lockdown, use Android Enterprise Device Owner + lock task / kiosk mode (IT-managed). Soft Steps cannot block a factory reset by itself.',
    action: 'os-docs',
  },
  {
    id: 'mdm-schools',
    title: 'MDM note for schools / clinics',
    blurb:
      'For supervised fleets: Apple School Manager + Jamf / Intune (or similar) with Supervised mode and Single App Mode / Autonomous Single App Mode, restricting erase. Soft Steps has no MDM of its own. In a clinic or school, follow that organization’s privacy and device rules.',
    action: 'os-docs',
  },
]

export type GuidedSetupState = {
  /** Step id → completed */
  completed: Partial<Record<GuidedSetupStepId, boolean>>
  /** Caregiver dismissed the post-customization backup nudge */
  backupPromptDismissed?: boolean
  /** First customization detected (local) */
  customizedOnce?: boolean
  updatedAt?: string
}

const STORAGE_KEY = 'soft-steps-guided-setup-by-profile'

function empty(): GuidedSetupState {
  return { completed: {} }
}

function readMap(): Record<string, GuidedSetupState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, GuidedSetupState>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeMap(map: Record<string, GuidedSetupState>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map))
  } catch {
    /* quota */
  }
}

export function loadGuidedSetup(profileId: string): GuidedSetupState {
  const existing = readMap()[profileId]
  if (!existing) return empty()
  return {
    completed: existing.completed && typeof existing.completed === 'object' ? existing.completed : {},
    backupPromptDismissed: Boolean(existing.backupPromptDismissed),
    customizedOnce: Boolean(existing.customizedOnce),
    updatedAt: typeof existing.updatedAt === 'string' ? existing.updatedAt : undefined,
  }
}

export function saveGuidedSetup(profileId: string, state: GuidedSetupState) {
  const map = readMap()
  map[profileId] = {
    ...state,
    completed: { ...state.completed },
    updatedAt: new Date().toISOString(),
  }
  writeMap(map)
}

export function toggleGuidedSetupStep(
  profileId: string,
  stepId: GuidedSetupStepId,
  done?: boolean,
): GuidedSetupState {
  const prev = loadGuidedSetup(profileId)
  const nextDone = done ?? !prev.completed[stepId]
  const next: GuidedSetupState = {
    ...prev,
    completed: { ...prev.completed, [stepId]: nextDone },
  }
  saveGuidedSetup(profileId, next)
  return next
}

export function markGuidedSetupCustomized(profileId: string): GuidedSetupState {
  const prev = loadGuidedSetup(profileId)
  if (prev.customizedOnce) return prev
  const next: GuidedSetupState = {
    ...prev,
    customizedOnce: true,
    completed: { ...prev.completed, 'customize-board': true },
  }
  saveGuidedSetup(profileId, next)
  return next
}

export function dismissBackupPrompt(profileId: string): GuidedSetupState {
  const prev = loadGuidedSetup(profileId)
  const next: GuidedSetupState = { ...prev, backupPromptDismissed: true }
  saveGuidedSetup(profileId, next)
  return next
}

/** Show “backup recommended” after first customization until dismissed or export checked. */
export function shouldShowBackupPrompt(state: GuidedSetupState): boolean {
  if (!state.customizedOnce) return false
  if (state.backupPromptDismissed) return false
  if (state.completed['export-backup']) return false
  return true
}

export function guidedSetupProgress(state: GuidedSetupState): { done: number; total: number } {
  const total = GUIDED_SETUP_STEPS.length
  const done = GUIDED_SETUP_STEPS.filter((s) => state.completed[s.id]).length
  return { done, total }
}

export function removeGuidedSetup(profileId: string) {
  const map = readMap()
  if (!(profileId in map)) return
  delete map[profileId]
  writeMap(map)
}
