/** Plain-text Soft Steps guide for SLPs / educators (Share API / clipboard). */

export const SOFT_STEPS_APP_LINK = 'https://github.com/1988Mufasa/soft-steps'

export function buildTherapistEducatorGuideText(): string {
  return [
    'Soft Steps — Built for Clinics, Classrooms & Home',
    '',
    'Soft Steps is an AAC-only Talk board for children (ages 3–18) and adults who use AAC. There is no learning-games hub. The core board is a fixed 4×4 Fitzgerald grid.',
    '',
    '• Offline-first after install — no Soft Steps cloud',
    '  After install, AAC Talk, First–Then, check-ins, and voice clips stay on-device. No Soft Steps accounts, no ads, and no Soft Steps cloud. Data stays on the device unless a grown-up exports a backup.',
    '',
    '• Motor Planning Protection (Mask Mode)',
    '  Hide or reveal buttons on the fixed 4×4 core without shifting word positions, with Fitzgerald Key color coding.',
    '',
    '• Classroom & Sensory Controls',
    '  Repeat Tap Cooldown (anti-stimming debounce), Touch Hold Delay, and a collapsible First–Then visual schedule bar.',
    '',
    '• Child-Safe Screen Lock',
    '  Built-in Parental Gate plus step-by-step iPad Guided Access support to keep kids safely in their communication board.',
    '',
    '• Privacy',
    '  Sensitive items such as message history, session notes, photos, and voice clips are encrypted on the device. Use the encrypted backup to move a board; other exports are not encrypted. Soft Steps is not a HIPAA covered service and does not claim HIPAA compliance. It hosts no health data, so there is no BAA. Follow your organization’s privacy and device rules.',
    '',
    `App / project: ${SOFT_STEPS_APP_LINK}`,
    '',
    'Shared from Soft Steps Parent Controls — for therapists, educators, and caregivers.',
  ].join('\n')
}
