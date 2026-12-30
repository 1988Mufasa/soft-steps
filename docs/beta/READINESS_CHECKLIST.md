# Soft Steps — beta readiness checklist (repo copy)

Canonical project-store copy: kept for Daniel’s Project as `docs/beta-readiness-checklist.md`.

See also [`AUDIT_GAPS.md`](./AUDIT_GAPS.md) and [`VERSIONING.md`](./VERSIONING.md).

## Done

- AAC-only Talk home, fixed 4×4, offline, no Soft Steps cloud accounts/analytics
- Store pack under `store/` (icons, splash, screenshots, listing, privacy drafts — location described as on-device only / not collected)
- CI on PR/main. `npm audit` is **not** zero after the Capacitor 8 / assets toolchain: `tar` is overridden to 8.2.3 and `minimatch` to 11.0.31. `@capacitor/assets@4.0.0` → `domutils` highs currently have no upstream fix; do not force-break that toolchain.
- PRs #16, #24, #28, #29, #32, #33 squash-merged; no open PRs blocking beta at audit time
- This pack: `docs/beta/`, ExportOptions, bump/archive/bundle scripts, fastlane stubs, manual `beta-release.yml`
- `ITSAppUsesNonExemptEncryption` = false (AES-GCM local backups documented)
- Marketing version aligned to `1.0.0` / build `1`

## Left / first-build reality

- Cloud Linux produced an **unsigned/debug-signed** `app-release.aab` (~17MB) proving the Gradle path; Play upload needs Daniel’s keystore
- TestFlight IPA needs Mac + full Xcode (impossible from Linux)
- Real-device items in the run sheet remain hardware-only

## Needs Daniel

1. Apple Developer Program + ASC app record  
2. Full Xcode → archive/upload TestFlight  
3. Play Console account + app  
4. Local upload keystore + `keystore.properties`  
5. Hosted privacy + support HTTPS URLs  
6. Tester lists (ASC + Play)  
7. Console App Privacy / Data safety answers  
8. Optional: add GitHub Actions secrets for signed AAB / future macOS runner  
9. Approve merge of the beta PR (do not auto-merge)
