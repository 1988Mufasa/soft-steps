# Soft Steps

AAC-first calm learning app (React / Vite / Capacitor). Talk board is the kid home screen.

## Run on your Mac

```bash
git clone https://github.com/1988Mufasa/soft-steps.git
cd soft-steps
git checkout cursor/aac-first-home-5418
chmod +x scripts/run-local.sh
./scripts/run-local.sh
```

Healthy boot: Vite ready + `Local: http://127.0.0.1:5173/`. Leave Terminal open. On failure, paste the full Terminal output.

## Talk main screen (reference layout)

- Landscape tablet-first, fixed full-screen, no page scroll
- Top bar: Back / Home / Search · centered title · toggles + ⋯ menu + lock
- Speak | sentence strip | Clear
- Left orange nav: Back, Core Words, QuickFires, Topics
- Fixed 4×4 Fitzgerald grid (pink folders including **Actions**, orange nouns/descriptors, green verbs, yellow pronoun, white social/misc)
- Motor-planning slots, mask/stage, cooldown, Model mode, parental gate, Learn from Topics, Calm Light / Sensory Dark

## Native shells

- `npm run mobile:ios` / `npm run mobile:android` (Capacitor sync + open IDE)
- You must sign in Xcode / Android Studio — see `docs/STORE_PACKAGING.md`
