import { DEVICE_LOCK_COPY } from '../security/destructiveActions'
import { AT_REST_LIMITS, NOT_ENCRYPTED_AT_REST_LIST } from '../security/secureStorageCopy'
import { SecureStorageSummary } from '../components/SecureStorageStatus'
import { Link } from 'react-router-dom'
import { GatedExternalLink } from '../components/GatedExternalLink'
import { useParentSessionGuard } from '../hooks/useParentSessionGuard'

/**
 * Store-facing privacy copy for TestFlight / Play Internal / App Store review.
 * Device-local by design — no child accounts, no in-app purchases / subscriptions
 * (store list price is a one-time $9.99 USD paid download).
 */
export function Privacy() {
  useParentSessionGuard()
  return (
    <section className="care-page privacy-page">
      <header className="activity-header">
        <Link to="/" className="back-link">
          ← Talk
        </Link>
        <div className="activity-meta">
          <p className="eyebrow">Soft Steps</p>
          <h1>Privacy</h1>
        </div>
      </header>

      <p className="fine-print" data-testid="privacy-updated">
        Last updated: December 30, 2026
      </p>

      <article className="privacy-block">
        <h2>Who Soft Steps is for</h2>
        <p>
          Soft Steps is an AAC communication device for children (ages 3–18), adults who use AAC, and
          the grown-ups who support them. Talk board, profiles, and progress run on the device — no
          account required.
        </p>
      </article>

      <article className="privacy-block">
        <h2>What we store on the device</h2>
        <ul>
          <li>Parent PIN (salted hash only — never plain digits)</li>
          <li>Profiles, age setting (child 3–18 or adult) / adult starting level, favorites</li>
          <li>
            Optional birthday auto-age opt-in (flag in settings); exact birth dates stay in a
            device-local store and are excluded from backups / Admin JSON — Soft Steps never logs
            them
          </li>
          <li>AAC phrases, custom photos, local word/phrase mastery &amp; streaks</li>
          <li>
            Message history, recent spoken phrases, voice recordings, session notes, Speech Map
            entries, and a local activity log of tapped and searched words
          </li>
          <li>
            Grown-up-only usage log: daily session counts, messages spoken counts, and active
            foreground time (no message text), plus local integrity notes (clears / gaps / clock
            skew / lock-mode counts — not cryptographic security) — visible only after the Grown-ups
            PIN. The Talk math check does not open it
          </li>
          <li>
            Strict lock recovery code: salted hash only, device-local (plaintext shown once when
            enabling; never included in backups/exports); no Soft Steps cloud reset
          </li>
          <li>Optional check-in history and sensory / accessibility prefs</li>
        </ul>
        <p>
          Soft Steps does not create accounts on our servers and does not upload AAC taps, usage
          totals, or vocabulary content to the cloud. Everything stays in this browser or app install
          unless you export a file yourself.
        </p>
      </article>

      <article className="privacy-block" data-testid="privacy-at-rest">
        <h2>Encryption on this device</h2>
        <SecureStorageSummary />
        <p>
          The iPhone and iPad app keeps the key in the iOS Keychain. The Android app protects it
          with the Android Keystore. The key stays on this device and is never put in a backup. Talk
          opens without any extra passphrase.
        </p>
        <p>
          Soft Steps does not encrypt {NOT_ENCRYPTED_AT_REST_LIST}. Those rely on the device’s own
          lock and storage protection. {AT_REST_LIMITS}
        </p>
        <p>
          If the key is lost or data cannot be decrypted, Soft Steps keeps that data untouched and
          Talk keeps working. A grown-up can try again or choose to erase the locked items.
        </p>
      </article>

      <article className="privacy-block">
        <h2>Camera &amp; microphone</h2>
        <p>
          Camera is used only when a grown-up or caregiver adds a photo (stories, AAC, routines).
          Microphone is used for on-device custom AAC voice clips (voice bank) and for optional
          partner Mic listening — Soft Steps enables listening <strong>only</strong> when the
          browser/OS supports on-device speech recognition. Listening is off in the iPhone and iPad
          app. Soft Steps
          does not fall back to cloud speech recognition and does not upload audio recordings to Soft
          Steps servers. Voice banking asks for clear consent before recording someone else’s voice;
          clips stay on this device and may be copied only when a caregiver exports a backup, board
          file, or QR code with audio.
          Permissions are requested by the OS when you tap those features.
        </p>
      </article>

      <article className="privacy-block">
        <h2>Location (optional place detection)</h2>
        <p>
          GPS place detection is off by default. Soft Steps does not ask for location at launch or
          during a normal Talk session. A grown-up may turn it on so Soft Steps can match nearby
          favorite place labels (Home, School, and similar) for context suggestions. Soft Steps uses
          approximate / when-in-use location only — never Always or background. Place{' '}
          <strong>labels</strong> may be saved in settings; precise coordinates stay in a
          device-local store for matching, are never uploaded, and are excluded from caregiver
          backups and board JSON. Talk works fully if you deny permission or leave GPS off; manual
          place chips always work.
        </p>
      </article>

      <article className="privacy-block">
        <h2>Mulberry Symbols</h2>
        <p>
          AAC Talk includes Mulberry Symbols (© Steve Lee), licensed under Creative Commons
          Attribution-ShareAlike 4.0 — see{' '}
          <GatedExternalLink href="https://mulberrysymbols.org">
            mulberrysymbols.org
          </GatedExternalLink>{' '}
          and the in-app license at <code>/symbols/MULBERRY-LICENSE.txt</code>.
        </p>
      </article>

      <article className="privacy-block">
        <h2>Network</h2>
        <p>
          Soft Steps is offline-first after install — AAC Talk, Speak (on-device TTS), routines, and
          caregiver tools run on the device without Soft Steps servers. Soft Steps has no accounts
          and no in-app purchases or subscriptions. Soft Steps does not collect payments inside the
          app. Soft Steps does not sell personal data and does not show third-party ads. Soft Steps
          does not embed YouTube Kids or other external video hosts. Optional partner Mic
          listening runs only with on-device speech recognition; when that is unavailable Soft
          Steps disables those controls instead of using cloud ASR.
        </p>
      </article>

      <article className="privacy-block">
        <h2>Pricing</h2>
        <p>
          Soft Steps is sold as a one-time $9.99 (USD) paid download on the App Store and Google
          Play. Soft Steps does not sell subscriptions, free trials, or one-time unlocks inside the
          app. There is no checkout, no Stripe, and no card entry of any kind.
        </p>
      </article>

      <article className="privacy-block">
        <h2>Backups</h2>
        <p>
          Grown-ups can export an AES‑GCM encrypted <code>.softsteps-backup</code> file (settings,
          AAC boards/masks, photos, voice clips, progress, check-in ids / feeling fields, and daily
          usage counts — counts only; no message history, recent or other spoken phrases, check-in sentences, partner-model
          labels, last partner utterance, session-note text, or Speech Map hear/say text; SLP usage-log labels redacted;
          precise favorite-place coordinates excluded; exact birth dates excluded — optional
          birthday auto-age opt-in flags may be included). Backups do include the individual
          words used from the board and how often. Older backups that still contain spoken phrases, check-in sentences, or
          partner-model labels restore for compatibility.
          Encryption uses a caregiver-chosen passphrase of at least 12 characters (PBKDF2); the
          Grown-ups PIN
          only authorizes export/import and is not the file key. PIN hashes are stripped from the
          payload. Soft Steps never logs or stores the passphrase or birth dates. You choose where to
          keep the file (device Files, AirDrop, USB, or your own iCloud Drive / Google Drive folder via
          the OS share sheet). Soft Steps does not embed cloud SDKs and never uploads backups to Soft
          Steps servers.
        </p>
      </article>

      <article className="privacy-block" data-testid="privacy-plaintext-exports">
        <h2>Unencrypted exports</h2>
        <p>
          Only the <code>.softsteps-backup</code> file is encrypted. These are not, so anyone who
          gets a copy can read them. Soft Steps warns you before each one.
        </p>
        <ul>
          <li>
            Board JSON, Full Admin JSON, and the board + progress package: custom words, names on
            buttons, photos, and voice recordings. They leave out message history, recent and
            other spoken phrases, session-note text, Speech Map text, the last partner utterance, activity-log
            words, and exact locations.
          </li>
          <li>
            The board + progress package also includes the individual words used from the board
            and how often, so progress can move to another device.
          </li>
          <li>Folder QR codes: that folder’s words and phrases, and short audio if turned on.</li>
          <li>Printed board: the visible words on the board.</li>
          <li>Week summary: profile name and check-in feelings and needs, without sentences.</li>
          <li>Progress (IEP) PDF: profile name and counts, without search words.</li>
        </ul>
      </article>

      <article className="privacy-block">
        <h2>Grown-up unlock</h2>
        <p>
          Parent settings require a PIN (salted PBKDF2). The same PIN protects the usage log,
          backups, the board editor, board file imports, message history, session notes, check-in
          sentences, and Speech Map. The math check on Talk opens only quick tools such as Edit
          Mode. Recent spoken phrases can still appear on the Talk board for the communicator.
          Unlock sessions expire after 15 minutes or 5 minutes of idle time, and end when Soft
          Steps goes to the background or the screen locks. Talk stays available. Repeated wrong PINs lock out with increasing delays. Optional
          strict lock mode hardens in-app exits; it is not an unbypassable OS kiosk. Exit uses
          long-press + PIN or a one-time recovery code (salted hash only). Losing both means clearing
          app data — Soft Steps has no remote unlock.
        </p>
        <p>{DEVICE_LOCK_COPY}</p>
        <p>
          The iPhone and iPad app blurs its screen in the app switcher. On Android 13 and later the
          app hides its recents preview. On older Android versions it blocks recents previews and
          screenshots while Grown-ups tools are unlocked. A web browser cannot hide these previews.
        </p>
      </article>

      <article className="privacy-block" data-testid="privacy-hipaa">
        <h2>Clinics, schools &amp; HIPAA</h2>
        <p>
          Soft Steps is not a HIPAA covered service and does not claim HIPAA compliance. Soft Steps
          does not host protected health information, so it does not offer a business associate
          agreement (BAA). If you use Soft Steps in a clinic, school, or other organization, follow
          that organization’s privacy, device, and sharing rules.
        </p>
        <p>Soft Steps is not a medical device and does not diagnose or treat any condition.</p>
      </article>

      <article className="privacy-block">
        <h2>Accessibility</h2>
        <p>
          Soft Steps supports VoiceOver / TalkBack with skip links, focus outlines, and page
          announcements. Grown-ups can enable reduced motion (including follow system Reduce
          Motion), sensory-friendly soft audio, and Quiet mode.
        </p>
      </article>

      <article className="privacy-block">
        <h2>Contact &amp; support</h2>
        <p>
          Questions about privacy: use the contact email listed with your App Store / Play listing
          when Soft Steps is published. Project feedback opens behind a grown-up check.
        </p>
        <GatedExternalLink href="https://github.com/1988Mufasa/soft-steps/issues">
          Support / feedback
        </GatedExternalLink>
      </article>
    </section>
  )
}
