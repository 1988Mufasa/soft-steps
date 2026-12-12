#!/usr/bin/env bash
# Build Soft Steps Android App Bundle (AAB).
# Release signing applies only when android/keystore.properties exists.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
ANDROID="$ROOT/android"
export ANDROID_HOME="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Android/Sdk}}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"

if [[ ! -d "$ANDROID_HOME/platforms" ]]; then
  echo "Android SDK not found at ANDROID_HOME=$ANDROID_HOME" >&2
  echo "Install cmdline-tools + platforms;android-36 + build-tools, or open Android Studio once." >&2
  exit 1
fi

if [[ ! -f "$ANDROID/local.properties" ]]; then
  echo "sdk.dir=$ANDROID_HOME" > "$ANDROID/local.properties"
  echo "Wrote $ANDROID/local.properties"
fi

VARIANT="${1:-release}"
case "$VARIANT" in
  release|debug) ;;
  *)
    echo "Usage: $0 [release|debug]" >&2
    exit 1
    ;;
esac

if [[ "$VARIANT" == "release" && ! -f "$ANDROID/keystore.properties" ]]; then
  echo "Note: android/keystore.properties missing — building unsigned/debug-signed release is not for Play upload."
  echo "Copy android/keystore.properties.example and create a local keystore first (docs/beta/PLAY_INTERNAL.md)."
fi

if [[ "$VARIANT" == "release" ]]; then
  GRADLE_TASK=":app:bundleRelease"
else
  GRADLE_TASK=":app:bundleDebug"
fi

cd "$ANDROID"
chmod +x ./gradlew
./gradlew "$GRADLE_TASK" --no-daemon

OUT="$ANDROID/app/build/outputs/bundle/${VARIANT}/app-${VARIANT}.aab"
if [[ -f "$OUT" ]]; then
  echo "AAB: $OUT"
  ls -lh "$OUT"
else
  echo "Expected AAB not found at $OUT" >&2
  find "$ANDROID/app/build/outputs" -name '*.aab' 2>/dev/null || true
  exit 1
fi
