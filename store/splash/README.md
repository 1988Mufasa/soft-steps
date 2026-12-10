# Soft Steps — splash assets

Background `#F5F6F8` (matches Capacitor SplashScreen). Icon centered.

| Path | Use |
|------|-----|
| `source/splash-2732.png` | Master square |
| `ios/` | Universal + landscape/portrait canvases |
| `android/` | Land/port density canvases |

Copy into Capacitor `resources/` then `npx @capacitor/assets generate` on a Mac if you want to refresh native projects. Store pack here is self-contained for submission prep.

Regenerate: `npm run store:assets`
