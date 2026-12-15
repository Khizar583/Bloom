# Bloom refresh

## What changed
- Removed browser push notifications and reminder scheduling from the app.
- Daily-only logging for Khwla and You, using the same Firebase login.
- Pink styling for Khwla and blue styling for You.
- Drinks, no-chai flag, water, breakfast/lunch/dinner and meetha entries.
- No in-app history screen.
- Export all saved daily logs into a styled Excel workbook.

## Files
- Replace the deployed `index.html` with the supplied `index.html`.
- Update Firestore rules with `firestore.rules`.
- Keep your existing `manifest.webmanifest` and `icon.svg` if you want the current PWA icon/install metadata.

## Firestore
New records are stored at:
`users/{uid}/dailyLogs/{YYYY-MM-DD}`

The app uses the same Firebase project and existing Firebase Authentication account.
Both people sign in with the same account. Do not create a second account if you want one shared journal.

## Remove old notification infrastructure
After deploying and confirming the new app works, you can delete:
- `reminder-worker/`
- `.github/workflows/scheduled-reminders.yml`
- `firebase-messaging-sw.js`

Keep `.github/workflows/deploy-pages.yml`.

## Deploy
1. Back up your current repository.
2. Replace `index.html`.
3. Update Firestore rules in Firebase Console.
4. Commit and push to `main`.
5. Wait for the GitHub Pages deployment workflow to finish.
6. Sign in with your existing shared account.
7. Save a test day's entries and download the Excel workbook.

The Excel export loads ExcelJS from jsDelivr, so an internet connection is required when exporting.
