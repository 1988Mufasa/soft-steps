# Soft Steps — store submission pack

Self-contained assets and copy for Apple App Store + Google Play. **Does not change app behavior or the fixed 4×4 Talk core.**

| Path | Contents |
|------|----------|
| `icons/` | SVG/PNG masters + iOS / Android generated sizes |
| `splash/` | Splash masters + iOS / Android canvases |
| `screenshots/` | Landscape Talk board captures (phone + tablet) |
| `listing/` | App Store + Play title/subtitle/descriptions/keywords/ratings |
| `privacy/` | Privacy policy, COPPA, Apple App Privacy, Play Data Safety |
| `support/support-page.md` | Support / contact page text to host |
| `SUBMISSION_CHECKLIST.md` | Items only Daniel can do (accounts, signing, upload) |

## Regenerate

```bash
npm run store:assets
npm run build && npm run preview   # separate terminal
npm run store:screenshots
```

App id: `com.softsteps.aac` · Theme `#3661B0` · Splash bg `#F5F6F8`
