#!/usr/bin/env bash
# Build Soft Steps for the iOS Simulator (no signing), boot an iPad in landscape,
# launch Talk / math gate / caregiver Settings, and capture screenshots via simctl.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

ARTIFACT_DIR="${ARTIFACT_DIR:-$ROOT/artifacts/ios-screenshots}"
LOG_FILE="${LOG_FILE:-$ROOT/artifacts/ios-build.log}"
BUNDLE_ID="com.softsteps.aac"
SCHEME="App"
PROJECT="ios/App/App.xcodeproj"
DERIVED="$ROOT/artifacts/DerivedData"

mkdir -p "$ARTIFACT_DIR" "$(dirname "$LOG_FILE")" "$DERIVED"
: >"$LOG_FILE"

log() {
  echo "$@" | tee -a "$LOG_FILE"
}

log "== Soft Steps iOS simulator CI =="
log "cwd: $ROOT"
log "date: $(date -u '+%Y-%m-%dT%H:%M:%SZ')"
xcodebuild -version 2>&1 | tee -a "$LOG_FILE"
log ""

# Prefer a modern iPad Pro 13"; fall back to any available iPad.
# Device lines look like: "    iPad Pro 13-inch (M4) (CEF0587E-…) (Shutdown)"
# The chip tag (M4)/(A16) is NOT the UDID — match a real UUID only.
UUID_RE='[A-F0-9]{8}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{12}'

# Print "UDID|name" for the best available iPad (bash 3.2-safe, no nested fns).
pick_ipad() {
  local prefer="$1" # "13" | "pro" | "any"
  local line udid name
  while IFS= read -r line; do
    case "$prefer" in
      13) echo "$line" | grep -qi "iPad Pro 13" || continue ;;
      pro) echo "$line" | grep -qi "iPad Pro" || continue ;;
      any) ;;
    esac
    # Last UUID-looking paren group on the line is the device UDID.
    udid="$(printf '%s\n' "$line" | grep -Eo "$UUID_RE" | tail -n 1 || true)"
    [[ -n "$udid" ]] || continue
    name="$(printf '%s\n' "$line" | sed -E "s/^[[:space:]]+//; s/[[:space:]]+\\($udid\\).*//")"
    printf '%s|%s\n' "$udid" "$name"
    return 0
  done < <(xcrun simctl list devices available | grep -i "iPad" || true)
  return 1
}

DEVICE_INFO="$(pick_ipad 13 || pick_ipad pro || pick_ipad any || true)"
if [[ -z "${DEVICE_INFO:-}" ]]; then
  log "ERROR: No available iPad simulator runtime found."
  xcrun simctl list devices available 2>&1 | tee -a "$LOG_FILE"
  exit 1
fi

UDID="${DEVICE_INFO%%|*}"
DEVICE_NAME="${DEVICE_INFO#*|}"
if ! printf '%s\n' "$UDID" | grep -Eq "^${UUID_RE}$"; then
  log "ERROR: Parsed simulator id is not a UUID: '$UDID' (from '$DEVICE_INFO')"
  exit 1
fi
log "Using simulator: $DEVICE_NAME ($UDID)"

log "Building for generic iOS Simulator (CODE_SIGNING_ALLOWED=NO)…"
set +e
xcodebuild \
  -project "$PROJECT" \
  -scheme "$SCHEME" \
  -configuration Debug \
  -sdk iphonesimulator \
  -destination "generic/platform=iOS Simulator" \
  -derivedDataPath "$DERIVED" \
  -quiet \
  CODE_SIGNING_ALLOWED=NO \
  CODE_SIGNING_REQUIRED=NO \
  CODE_SIGN_IDENTITY="" \
  build 2>&1 | tee -a "$LOG_FILE"
BUILD_STATUS=${PIPESTATUS[0]}
set -e
if [[ "$BUILD_STATUS" -ne 0 ]]; then
  log "ERROR: xcodebuild failed with status $BUILD_STATUS"
  exit "$BUILD_STATUS"
fi

APP_PATH="$(find "$DERIVED/Build/Products" -name 'App.app' -type d | head -n 1 || true)"
if [[ -z "$APP_PATH" || ! -d "$APP_PATH" ]]; then
  log "ERROR: App.app not found under $DERIVED"
  find "$DERIVED/Build/Products" -maxdepth 3 -type d 2>&1 | tee -a "$LOG_FILE" || true
  exit 1
fi
log "App bundle: $APP_PATH"

PUBLIC_DIR=""
for candidate in "$APP_PATH/public" "$APP_PATH/dist" "$APP_PATH"; do
  if [[ -f "$candidate/index.html" ]]; then
    PUBLIC_DIR="$candidate"
    break
  fi
done
if [[ -z "$PUBLIC_DIR" ]]; then
  log "ERROR: Could not locate bundled web assets (index.html) inside App.app"
  find "$APP_PATH" -name 'index.html' 2>&1 | head -20 | tee -a "$LOG_FILE" || true
  exit 1
fi
log "Web assets: $PUBLIC_DIR"

boot_sim() {
  local state
  state="$(xcrun simctl list devices | grep "$UDID" | sed -n 's/.*(\(Booted\|Shutdown\|Shutting Down\)).*/\1/p' | head -1 || true)"
  if [[ "$state" == "Booted" ]]; then
    log "Simulator already booted"
  else
    log "Booting simulator…"
    xcrun simctl boot "$UDID" 2>&1 | tee -a "$LOG_FILE" || true
    xcrun simctl bootstatus "$UDID" -b 2>&1 | tee -a "$LOG_FILE"
  fi
  # Open Simulator.app so Device > Rotate menus / SpringBoard settle (needed for landscape).
  open -a Simulator --args -CurrentDeviceUDID "$UDID" 2>&1 | tee -a "$LOG_FILE" || true
  sleep 3
}

set_landscape() {
  log "Setting landscape orientation…"
  # Prefer Simulator menu; fall back quietly if UI automation is unavailable on the runner.
  osascript <<'APPLESCRIPT' 2>&1 | tee -a "$LOG_FILE" || true
tell application "Simulator" to activate
delay 1
tell application "System Events"
  if not (exists process "Simulator") then return
  tell process "Simulator"
    set frontmost to true
    delay 0.5
    try
      click menu item "Landscape Left" of menu "Orientation" of menu item "Orientation" of menu "Device" of menu bar 1
    on error
      try
        click menu item "Landscape Left" of menu "Rotate" of menu item "Rotate" of menu "Device" of menu bar 1
      on error
        try
          keystroke "left arrow" using {command down}
        end try
      end try
    end try
  end tell
end tell
APPLESCRIPT
  sleep 2
}

write_ci_boot() {
  local screen="$1"
  local boot="$PUBLIC_DIR/ci-boot.js"
  cat >"$boot" <<EOF
/* Generated by ci-ios-simulator-screenshots.sh — do not ship */
try {
  sessionStorage.setItem('soft-steps-ci', '${screen}');
} catch (e) {}
EOF
  log "Wrote ci-boot.js for screen=${screen}"
}

capture_screen() {
  local screen="$1"
  local out="$ARTIFACT_DIR/${screen}.png"

  log "---- screenshot: $screen ----"
  write_ci_boot "$screen"

  xcrun simctl uninstall "$UDID" "$BUNDLE_ID" 2>/dev/null || true
  xcrun simctl install "$UDID" "$APP_PATH" 2>&1 | tee -a "$LOG_FILE"
  xcrun simctl terminate "$UDID" "$BUNDLE_ID" 2>/dev/null || true
  xcrun simctl launch "$UDID" "$BUNDLE_ID" 2>&1 | tee -a "$LOG_FILE"

  # Allow splash + React + CI bootstrap to settle
  sleep 8
  set_landscape
  sleep 2

  xcrun simctl io "$UDID" screenshot "$out" 2>&1 | tee -a "$LOG_FILE"
  if [[ ! -f "$out" ]]; then
    log "ERROR: screenshot missing at $out"
    exit 1
  fi
  log "Saved $out ($(wc -c <"$out") bytes)"
}

boot_sim
set_landscape

capture_screen talk
capture_screen gate
capture_screen settings

# Reset boot hook so local DerivedData copies are not sticky
write_ci_boot ""
# Empty string still sets key — clear to no-op:
cat >"$PUBLIC_DIR/ci-boot.js" <<'EOF'
/* Soft Steps CI screenshot boot — no-op */
EOF

log "Done. Screenshots in $ARTIFACT_DIR"
ls -la "$ARTIFACT_DIR" | tee -a "$LOG_FILE"
