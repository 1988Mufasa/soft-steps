#!/usr/bin/env bash
# Archive Soft Steps for TestFlight and optionally upload.
# Requires macOS + full Xcode. Safe to dry-run archive without upload keys.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
IOS_APP="$ROOT/ios/App"
SCHEME="App"
ARCHIVE_PATH="${ARCHIVE_PATH:-$ROOT/build/SoftSteps.xcarchive}"
EXPORT_PATH="${EXPORT_PATH:-$ROOT/build/ios-export}"
EXPORT_OPTIONS="$ROOT/ios/ExportOptions.plist"

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo "iOS archive requires macOS + Xcode. On Linux, skip this script and use docs/beta/TESTFLIGHT.md on a Mac." >&2
  exit 1
fi

if ! command -v xcodebuild >/dev/null; then
  echo "xcodebuild not found. Install full Xcode.app, not only Command Line Tools." >&2
  exit 1
fi

mkdir -p "$(dirname "$ARCHIVE_PATH")" "$EXPORT_PATH"

echo "==> Archiving $SCHEME"
xcodebuild \
  -project "$IOS_APP/App.xcodeproj" \
  -scheme "$SCHEME" \
  -configuration Release \
  -destination 'generic/platform=iOS' \
  -archivePath "$ARCHIVE_PATH" \
  clean archive \
  CODE_SIGN_STYLE=Automatic

echo "==> Exporting IPA"
xcodebuild \
  -exportArchive \
  -archivePath "$ARCHIVE_PATH" \
  -exportPath "$EXPORT_PATH" \
  -exportOptionsPlist "$EXPORT_OPTIONS"

IPA="$(find "$EXPORT_PATH" -name '*.ipa' | head -n 1)"
if [[ -z "$IPA" ]]; then
  echo "No IPA found under $EXPORT_PATH" >&2
  exit 1
fi
echo "IPA: $IPA"

if [[ "${UPLOAD:-0}" != "1" ]]; then
  echo "Skipping upload (set UPLOAD=1 with App Store Connect API key env vars to upload)."
  echo "Required env when uploading:"
  echo "  APP_STORE_CONNECT_API_KEY_PATH  (or .p8 path)"
  echo "  APP_STORE_CONNECT_KEY_ID"
  echo "  APP_STORE_CONNECT_ISSUER_ID"
  exit 0
fi

: "${APP_STORE_CONNECT_KEY_ID:?}"
: "${APP_STORE_CONNECT_ISSUER_ID:?}"
: "${APP_STORE_CONNECT_API_KEY_PATH:?}"

echo "==> Uploading to App Store Connect"
xcrun altool --upload-app \
  --type ios \
  --file "$IPA" \
  --apiKey "$APP_STORE_CONNECT_KEY_ID" \
  --apiIssuer "$APP_STORE_CONNECT_ISSUER_ID"

echo "Upload requested. Wait for TestFlight processing in App Store Connect."
