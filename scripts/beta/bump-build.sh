#!/usr/bin/env bash
# Bump iOS CURRENT_PROJECT_VERSION and Android versionCode together.
# Usage:
#   ./scripts/beta/bump-build.sh        # increment by 1
#   ./scripts/beta/bump-build.sh 12     # set absolute build number
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PBX="$ROOT/ios/App/App.xcodeproj/project.pbxproj"
GRADLE="$ROOT/android/app/build.gradle"

current_ios="$(grep -m1 'CURRENT_PROJECT_VERSION = ' "$PBX" | sed -E 's/.*CURRENT_PROJECT_VERSION = ([0-9]+);/\1/')"
current_android="$(grep -m1 'versionCode ' "$GRADLE" | sed -E 's/.*versionCode[[:space:]]+([0-9]+).*/\1/')"

if [[ -n "${1:-}" ]]; then
  if ! [[ "$1" =~ ^[0-9]+$ ]]; then
    echo "Build number must be a positive integer." >&2
    exit 1
  fi
  next="$1"
else
  # Prefer the higher of the two so they stay aligned after drift.
  base="$current_ios"
  if (( current_android > current_ios )); then
    base="$current_android"
  fi
  next=$((base + 1))
fi

# Replace every CURRENT_PROJECT_VERSION assignment (Debug + Release).
sed -i -E "s/CURRENT_PROJECT_VERSION = [0-9]+;/CURRENT_PROJECT_VERSION = ${next};/g" "$PBX"
# Replace the defaultConfig versionCode line only.
sed -i -E "s/(versionCode[[:space:]]+)[0-9]+/\1${next}/" "$GRADLE"

echo "Build number → ${next} (was iOS ${current_ios}, Android ${current_android})"
echo "Marketing version unchanged — edit package.json / MARKETING_VERSION / versionName by hand if needed."
