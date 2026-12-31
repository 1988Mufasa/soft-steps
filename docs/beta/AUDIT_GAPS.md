# Soft Steps — release-prep audit (beta gaps)

**Audited against:** `main` @ `8dbf8eda` (2026-12-12 America/Indianapolis)  
**PRs verified squash-merged on GitHub:** #16, #24, #28, #29, #32, #33. **Open PRs at audit time:** none (nothing blocking beta from those listed).  
**`npm audit` (re-run 2026-12-30 on `main` @ `8d11412`):** 8 vulnerabilities, all dev/build tooling: 4 high via `@capacitor/assets` → `domutils` and 4 moderate via `vite-plugin-pwa` → `glob`. `npm audit --omit=dev`: 0 vulnerabilities. (The original audit on `8dbf8eda` reported 0.)

## Already in good shape

| Area | Status |
|------|--------|
| App id `com.softsteps.aac` | Matches Capacitor, Android `applicationId`, iOS bundle id |
| AAC-only Talk home / landscape | Documented + native orientation locks |
| Offline / no Soft Steps accounts | Privacy policy + in-app `/privacy` |
| Store pack | `store/` icons, splash, screenshots, listing, privacy, COPPA, Data Safety, Apple App Privacy |
| Permissions | Camera + mic; optional coarse / when-in-use location for grown-up place detection (off by default); Android `allowBackup=false` |
| CI | `.github/workflows/ci.yml` typecheck/lint/unit/build/smoke/device-matrix |
| Capacitor 8 shells | `ios/`, `android/` present; splash/status bar themed |
| Pilot / device docs | `docs/STORE_PACKAGING.md`, `PILOT_GUIDE.md`, device checklists |

## Gaps closed in this beta PR

| Gap | Fix |
|-----|-----|
| No TestFlight / Play internal runbooks beyond high-level notes | `docs/beta/TESTFLIGHT.md`, `PLAY_INTERNAL.md` |
| No tester-facing beta notes / What to Test | `RELEASE_NOTES.md`, `WHAT_TO_TEST.md` |
| No `ITSAppUsesNonExemptEncryption` | Set `false` in `Info.plist` with AES-GCM backup documented |
| No `ExportOptions.plist` / archive scripts | `ios/ExportOptions.plist` + `scripts/beta/ios-archive-upload.sh` |
| No Play signing template | `keystore.properties.example` + conditional `signingConfigs` |
| No build-number bump helper | `scripts/beta/bump-build.sh` + `VERSIONING.md` |
| No manual CI skeleton for beta artifacts | `.github/workflows/beta-release.yml` (`workflow_dispatch`) |
| `package.json` `0.1.0` vs native `1.0` | Aligned marketing version to `1.0.0` |
| Android `.gitignore` left keystore patterns commented | Uncommented `*.jks` / `*.keystore`; ignore `keystore.properties` |
| SUBMISSION_CHECKLIST said `App.xcworkspace` | Point at `App.xcodeproj` (Capacitor SPM) |

## Still open (needs Daniel / Mac / consoles)

| Gap | Why |
|-----|-----|
| Apple Developer Program + ASC app record | Paid account; SMS/2FA |
| Google Play Console app + internal track | Paid/registered account |
| Upload keystore + distribution certs | Must stay offline / secret |
| Hosted privacy + support **HTTPS URLs** | Markdown exists; URL not published |
| Internal/external tester lists | Emails in ASC / Play |
| App Privacy + Data safety console answers | Drafts in `store/privacy/` — paste + confirm |
| First **signed** TestFlight IPA | Needs full Xcode on Mac |
| First **signed** Play AAB upload | Needs keystore Daniel creates |
| Real-device Guided Access / pin / Silent switch / external switch | Hardware only |

## First beta build status (this environment)

- **Web:** typecheck / lint / vitest (134) / `npm run build` green locally on the PR branch
- **Android AAB:** `bundleRelease` succeeded on cloud Linux (`ANDROID_HOME` cmdline-tools + API 36) → `android/app/build/outputs/bundle/release/app-release.aab` (~17MB). **Not upload-signed** (no keystore committed — correct). Daniel signs before Play Internal.
- **iOS IPA:** not built — no Xcode on Linux; Mac lacks full Xcode.app per run sheet.

## Version snapshot after this PR

- `package.json`: `1.0.0`
- iOS `MARKETING_VERSION`: `1.0.0` · `CURRENT_PROJECT_VERSION`: `1`
- Android `versionName`: `1.0.0` · `versionCode`: `1`
