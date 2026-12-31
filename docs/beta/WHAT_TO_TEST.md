# Soft Steps — TestFlight “What to Test”

Paste into App Store Connect → TestFlight → What to Test. Keep under 4000 characters.

---

Soft Steps beta — AAC Talk board (com.softsteps.aac)

Soft Steps is an offline AAC device (not a learning-games hub). After install you should land on Talk with a fixed 4×4 Core Words board. No accounts, no Soft Steps cloud sync, no ads, no IAP / no subscriptions (store list price is a one-time $9.99 USD paid download).

Please try:
1) Open from the home icon → Talk (Core 4×4), landscape. Confirm the 16 slots never rearrange.
2) Tap tiles → Speak. Check volume and that speech is audible.
3) Airplane Mode → force-quit → reopen from home icon. Talk + Speak should still work.
4) Grown-ups (math check) → change PIN from starter 1234. Optional: Snap & Add, voice bank one word, Find strip, First–Then, Partner Mode.
5) Set a device passcode. iOS: turn on Guided Access and confirm Home/Control Center stay locked until you end the session. Android: pin the app and confirm unpin needs the device PIN.
6) Optional strict lock mode (Grown-ups): read the honest limits, save the one-time recovery code, confirm Speak/Emergency still work, and exit with long-press + PIN (math alone must not exit). Not an unbypassable kiosk.
7) If you use switch access: enable scanning on Symbols, Space/Select to activate a cell, then turn scanning off. Core slots must stay put.
8) Rotate / safe areas: Speak, Clear, and all 16 tiles must stay tappable (phone + tablet).
9) Optional GPS place detection: open Context → Enable GPS (Grown-ups). Soft Steps should ask for approximate / when-in-use location only after that gate — never at launch. Deny once and confirm Talk still works; allow once, save “here as Home,” and confirm a place label appears (no raw coordinates on screen). Soft Steps never uploads location.

10) Privacy: Grown-ups → Security & privacy should say sensitive data is encrypted on this device. Leave the app while Grown-ups is open; on return it should ask for the PIN again and Talk should still work. The app switcher should hide the screen (iOS, Android 13+).
11) Backups: Grown-ups → Backup & restore. New encrypted backups need a passphrase of 12+ characters (not your PIN). An optional birth date for auto-age stays on this device and is never in a backup, so re-enter it after restoring elsewhere. Board files, QR codes, printouts, summaries, and PDFs are not encrypted and warn first. Picking a file, taking a photo, or using the share sheet should keep you unlocked.
12) Optional Mic: partner listening appears only where on-device speech recognition is available. It is off in the iOS app and never uses cloud recognition. Voice bank recording is separate.

Privacy: the usage log and message history need the Grown-ups PIN. Soft Steps is for ages 3–18 and adults. It is not a HIPAA covered service and claims no HIPAA compliance. It hosts no health data, so there is no BAA. In a clinic or school, follow that organization’s rules.

Known limits: Soft Steps’ Lock-to-Talk / strict lock is a hardened in-app deterrent — use a device passcode and Guided Access / screen pin for real protection. Soft Steps cannot block factory reset. Some Mulberry icons may need one online open before looking correct offline. Real Silent-switch, OS voice quality, external switches, and native splash→Talk need physical devices.

Feedback (no in-app cloud): email the support address on the invite, or open a grown-up-only GitHub issue at github.com/1988Mufasa/soft-steps/issues — never post a child’s name, photo, or voice clip. Include device, OS, build number, and online vs airplane mode.

Thank you for helping us make Soft Steps calm and reliable for AAC.
