# Soft Steps — beta testing pack

Prep for **TestFlight** (iOS) and **Google Play Internal testing** (Android). Keeps Soft Steps AAC-only, fixed 4×4 core, fully offline — no cloud accounts, analytics, or Soft Steps servers.

| Doc | Purpose |
|-----|---------|
| [`RELEASE_NOTES.md`](./RELEASE_NOTES.md) | Tester-facing release notes + feedback path |
| [`WHAT_TO_TEST.md`](./WHAT_TO_TEST.md) | TestFlight “What to Test” blurb (&lt; 4000 chars) |
| [`TESTFLIGHT.md`](./TESTFLIGHT.md) | Internal + external TestFlight, export compliance, Mac archive/upload |
| [`PLAY_INTERNAL.md`](./PLAY_INTERNAL.md) | Play Internal testing, AAB signing via local secrets, upload |
| [`VERSIONING.md`](./VERSIONING.md) | `versionName` / `versionCode` / `CFBundleVersion` scheme |
| [`AUDIT_GAPS.md`](./AUDIT_GAPS.md) | Release-prep audit vs remaining beta gaps |

**Scripts:** `scripts/beta/` · **Fastlane stubs:** `ios/fastlane/`, `android/fastlane/` · **CI skeleton:** `.github/workflows/beta-release.yml` (manual only).

App id: `com.softsteps.aac`. Never commit keystores, API keys, or App Store Connect / Play service-account JSON.
