# Soft Steps — beta versioning

Keep marketing version, native build numbers, and `package.json` aligned before every TestFlight / Play upload.

| Surface | Field | Beta start | Rule |
|---------|-------|------------|------|
| npm | `package.json` → `version` | `1.0.0` | Match iOS/Android marketing version |
| iOS | `MARKETING_VERSION` (`CFBundleShortVersionString`) | `1.0.0` | User-facing version string |
| iOS | `CURRENT_PROJECT_VERSION` (`CFBundleVersion`) | `1` | **Must increase** for every App Store Connect upload |
| Android | `versionName` | `1.0.0` | Same as marketing version |
| Android | `versionCode` | `1` | **Must increase** for every Play upload (integer) |

## Bump script

```bash
# Increment both native build integers by 1 (does not change marketing 1.0.0)
./scripts/beta/bump-build.sh

# Set absolute build number
./scripts/beta/bump-build.sh 12
```

Edit marketing version by hand in:

- `package.json`
- `ios/App/App.xcodeproj/project.pbxproj` (`MARKETING_VERSION`)
- `android/app/build.gradle` (`versionName`)

Then run `bump-build.sh` if the build integer also needs a tick.

## Why this matters

- TestFlight rejects a duplicate `CFBundleVersion` for the same bundle id.
- Play Internal rejects a duplicate or lower `versionCode`.
- Do not reuse build `1` after the first successful upload of that track.
