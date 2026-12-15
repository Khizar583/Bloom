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


## Login session duration
The current code uses Firebase Authentication's default browser persistence because it calls `getAuth(app)` without setting a different persistence mode. In supported browsers, Firebase's default is local persistence: signing in normally keeps the session across browser restarts until the user signs out, browser/site data is cleared, or the authentication session is otherwise invalidated. The app does not configure a fixed session-expiry timer.


## Login session expiry
This version does not set a custom session-expiry timer. It uses Firebase Authentication's default browser persistence (`local` persistence in supported browsers). That means the shared account normally remains signed in after closing and reopening the browser, until someone signs out, clears site/browser data, or the account/session is otherwise invalidated. Firebase ID tokens are short-lived (about one hour) and the Firebase SDK refreshes them automatically while the refresh session remains valid; that one-hour token lifetime is not the user's sign-in expiry timer.

## Latest requested UI refinements
- Generic login heading: no Khwla name on the login screen.
- Khwla's affectionate note remains visible after sign-in.
- Khizar replaces generic "You/Your" labels in the interface.
- Custom inline cup illustrations are used for the drink counters, including coffee and black tea.
- Meetha entries and dropdowns have upgraded styling.


## Excel export fix
The Excel export now loads ExcelJS from esm.sh and resolves the Workbook constructor from either the default or named module export. If the export button is used, an internet connection is required to load the library.

## Install Bloom as an app (PWA)

The package now includes `manifest.webmanifest`, `service-worker.js`, `icon.svg`, and 192px/512px app icons. Upload all of these files and the updated `index.html` to the same GitHub Pages folder (the repository root, alongside the existing deployment files). Keep the `icons` folder and its two PNG files intact.

After GitHub Pages finishes deploying, open the HTTPS site:
- **Android / Chrome:** tap **Install Bloom** when it appears, or use the browser menu and choose **Install app** / **Add to Home screen**.
- **iPhone / Safari:** tap **Share**, then **Add to Home Screen**. iOS does not expose the same automatic install prompt as Chrome, so the app displays the manual steps.
- **Desktop Chrome / Edge:** use **Install Bloom** or the install icon in the address bar.

The app opens in a standalone window after installation. The service worker caches the app shell; Firebase sign-in, saving and loading records, and Excel export still need an internet connection. The install option requires the site to be served over HTTPS (GitHub Pages provides HTTPS).

If you already had Bloom installed, close and reopen it after deployment so the updated app shell can install. Browser caching may delay the new install prompt briefly.
