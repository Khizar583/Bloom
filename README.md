# Bloom, My Love — free Firebase + GitHub Pages edition

## What is included
- Mobile-first wellness tracker for Khwla.
- Email/password authentication.
- Firestore cloud history, shared across devices when the same account is used.
- Lifetime totals calculated from all saved daily records.
- Tea check-ins, water tracking, meal completion/missed reasons.
- CSV history export.
- Firebase Cloud Messaging web push registration.
- Service worker for background push notifications.
- GitHub Actions reminder sender, scheduled every 5 minutes.
- GitHub Pages deployment workflow.

## Free-plan architecture
- Firebase Spark: Authentication (email/password), FCM, Firestore within Spark quota.
- GitHub Pages: static HTTPS hosting from a public GitHub repository.
- GitHub Actions: scheduled sender. Public repositories use standard GitHub-hosted runners at no charge; private repositories have included minutes/limits.
- No Firebase Cloud Functions or Cloud Scheduler are used.

Free quotas can change. Firebase Spark Firestore currently includes 1 GiB storage, 20,000 writes/day and 50,000 reads/day (check the current pricing page). If quotas are exceeded on Spark, the affected service is paused until quota resets; it does not automatically charge you. Do not link a billing account if you want to stay on Spark.

## A. Create Firebase project
1. Go to https://console.firebase.google.com and create `Bloom-My-Love`.
2. Keep the project on Spark. Do not upgrade to Blaze and do not add billing.
3. Build > Authentication > Get started > Sign-in method > enable Email/Password.
4. Build > Firestore Database > Create database. Choose production mode and a nearby region. Region choice is important and cannot easily be changed later.
5. Firestore > Rules: paste `firestore.rules` and Publish.
6. Project settings > General > Your apps > Add app > Web. Register the app and copy the Firebase config.
7. Project settings > Cloud Messaging > Web Push certificates > Generate key pair. Copy the public VAPID key.
8. In `index.html`, replace the six `PASTE_...` values in `firebaseConfig` and `VAPID_KEY`.
9. In `firebase-messaging-sw.js`, paste the same Firebase config values.

Firebase Web API config is not a private server credential. Firestore security rules protect user records. Never put a service-account private key or VAPID private key in the website.

## B. Create GitHub repository and deploy website
1. Create a GitHub account if needed.
2. Create a **public** repository named `bloom-my-love` (GitHub Pages on GitHub Free is available for public repositories).
3. Upload the project files and folders from this package to the repository root. Keep `.github/workflows/` and `reminder-worker/` folders.
4. In repository Settings > Pages > Build and deployment, choose **GitHub Actions** as the source.
5. Push to the `main` branch. The workflow `Deploy Bloom to GitHub Pages` publishes the site.
6. Your URL will be `https://YOUR_GITHUB_USERNAME.github.io/bloom-my-love/`.
7. Edit `reminder-worker/send-reminders.mjs`: replace both occurrences of `https://YOUR_GITHUB_USERNAME.github.io/YOUR_REPOSITORY` with your actual GitHub Pages URL (keep the trailing slash for the link). Commit the change.

## C. Set up free scheduled background push reminders
This uses GitHub Actions instead of Firebase Cloud Functions / Cloud Scheduler. GitHub Actions schedule runs on UTC and can be delayed; the script checks Asia/Karachi time and sends reminders within a 7-minute grace window. GitHub's scheduled workflows run on the default branch and may be delayed during high load. This is not guaranteed minute-exact.

1. In Firebase Console > Project settings > Service accounts > Generate new private key. Download the JSON file. Treat it like a password.
2. In GitHub repository > Settings > Secrets and variables > Actions > New repository secret:
   - Name: `FIREBASE_SERVICE_ACCOUNT`
   - Value: paste the complete JSON file contents.
3. Never commit this JSON file into the repository or share it in chat.
4. In GitHub Actions tab, run `Scheduled push reminders` using Run workflow to test. The run log should show `Reminder scan ... sent N notification(s).`
5. Scheduled runs will then happen approximately every five minutes. Ensure Actions are enabled in repository settings.

The service account key is used only in GitHub Actions. Admin SDK bypasses Firestore security rules, so protect the secret carefully. If exposed, revoke/delete the key in Google Cloud IAM immediately.

## D. Install on Khwla's phone
1. Open the GitHub Pages URL on her phone.
2. Create one account with email and password. Use the same account on another phone if you both want to see the same journal.
3. Install the site:
   - Android Chrome: menu > Install app / Add to Home screen.
   - iPhone Safari: Share > Add to Home Screen. Open the new home-screen app.
4. In the app, sign in and press **Enable notifications on this phone**. Allow notifications.
5. Repeat notification setup on every phone/browser that should receive reminders.
6. Save the reminder times in Settings.

## E. Test
- Create an account and log in.
- Save today's tea check-in and add water/meal statuses.
- Refresh or open the same account on another device: data should sync.
- Check history and CSV export.
- Enable push notifications.
- For a quick push test, Firebase Console > Messaging can send a test notification to the device token. The automated scheduler sends at configured times.
- GitHub Actions > Scheduled push reminders > Run workflow can be used to test the worker, but it only sends if a configured reminder is currently due.

## Data structure
`users/{uid}` stores settings and profile metadata.
`users/{uid}/days/{YYYY-MM-DD}` stores one daily record.
`users/{uid}/devices/{tokenHash}` stores each browser's FCM token.
`users/{uid}/sent/{date_reminder_time}` prevents duplicate scheduled alerts.

## Privacy and safety
- This app stores wellness habit data, not medical records.
- Email/password authentication is enabled; use a strong unique password.
- Same login on multiple devices means anyone with that login can see/edit the journal.
- To make separate accounts share one journal, a more advanced membership/security model is needed.
- Firebase config in browser is public by design; security comes from Firestore Rules.
- Service-account JSON is highly sensitive. Store only in GitHub Actions Secrets.
- This project does not collect location or health-device data.
- Keep a CSV export backup periodically.

## Important limitations
- GitHub Actions cron can be delayed and is not a guaranteed alarm clock.
- FCM delivery depends on device/browser support, OS notification settings, connectivity, and battery management.
- On iPhone, web push requires iOS/iPadOS 16.4+ and the site added to the Home Screen before permission can be requested.
- Firebase Spark has quotas. Keep an eye on Firebase usage. This project intentionally does not use paid Cloud Functions or Cloud Scheduler.
