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
            Grown-up-only usage log: daily session counts, messages spoken counts, and active
            foreground time (no message text), plus local integrity notes (clears / gaps / clock
            skew / lock-mode counts — not cryptographic security) — visible only after the Grown-ups
            PIN session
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
          unless you export a backup file yourself.
        </p>
      </article>

      <article className="privacy-block">
        <h2>Camera &amp; microphone</h2>
        <p>
          Camera is used only when a grown-up or caregiver adds a photo (stories, AAC, routines).
          Microphone is used for on-device custom AAC voice clips (voice bank) and for optional
          partner Mic / Speech Map listening — Soft Steps enables listening{' '}
          <strong>only</strong> when the browser/OS supports on-device speech recognition. Soft Steps
          does not fall back to cloud speech recognition and does not upload audio recordings to Soft
          Steps servers. Voice banking asks for clear consent before recording someone else’s voice;
          clips stay on this device and may be copied only when a caregiver exports a local backup.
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
          does not embed YouTube Kids or other external video hosts. Optional partner Mic / Speech
          Map listening runs only with on-device speech recognition; when that is unavailable Soft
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
          usage counts — counts only; no spoken message text, check-in sentences, partner-model
          labels, last partner utterance, session-note text, or Speech Map hear/say text; SLP usage-log labels redacted;
          precise favorite-place coordinates excluded; exact birth dates excluded — optional
          birthday auto-age opt-in flags may be included). Older backups that still contain
          check-in sentences or partner-model labels restore for compatibility. Board, device-package,
          and Full Admin JSON exports use the same last-partner-utterance and session-note redaction.
          Encryption uses a caregiver-chosen passphrase (PBKDF2); the Grown-ups PIN
          only authorizes export/import and is not the file key. PIN hashes are stripped from the
          payload. Soft Steps never logs or stores the passphrase or birth dates. You choose where to
          keep the file (device Files, AirDrop, USB, or your own iCloud Drive / Google Drive folder via
          the OS share sheet). Soft Steps does not embed cloud SDKs and never uploads backups to Soft
          Steps servers.
        </p>
      </article>

      <article className="privacy-block">
        <h2>Grown-up unlock</h2>
        <p>
          Parent settings require a PIN (salted PBKDF2). Unlock sessions expire after 15 minutes or
          5 minutes of idle time. Repeated wrong PINs lock out with increasing delays. Optional
          strict lock mode hardens in-app exits; it is not an unbypassable OS kiosk. Exit uses
          long-press + PIN or a one-time recovery code (salted hash only). Losing both means clearing
          app data — Soft Steps has no remote unlock.
        </p>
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
