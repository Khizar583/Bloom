import admin from "firebase-admin";

const raw = process.env.FIREBASE_SERVICE_ACCOUNT;

if (!raw) {
  throw new Error("Missing FIREBASE_SERVICE_ACCOUNT secret");
}

const serviceAccount = JSON.parse(raw);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();
const messaging = admin.messaging();

const TZ = "Asia/Karachi";

const now = new Date();

const parts = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23"
}).formatToParts(now);

const p = Object.fromEntries(parts.map(x => [x.type, x.value]));

const dateKey = `${p.year}-${p.month}-${p.day}`;
const currentMinute = Number(p.hour) * 60 + Number(p.minute);

const fmt = n =>
  `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;

function minuteOf(time) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time || "")) {
    return -1;
  }

  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

const due = [];

function addDue(userId, key, time, title, body) {
  const target = minuteOf(time);

  // Seven-minute tolerance for GitHub Actions scheduling delays.
  if (
    target >= 0 &&
    currentMinute >= target &&
    currentMinute - target <= 7
  ) {
    due.push({
      userId,
      key: `${dateKey}_${key}_${time.replace(":", "")}`,
      title,
      body
    });
  }
}

// Read all user settings from Firestore.
const users = await db.collection("users").get();

console.log(`Checking ${users.size} user(s) at ${p.hour}:${p.minute} (${TZ})`);

for (const userDoc of users.docs) {
  const userId = userDoc.id;
  const profile = userDoc.data();
  const s = profile.settings || {};

  // Meal reminders
  if (s.mealReminders !== false) {
    addDue(
      userId,
      "breakfast",
      s.breakfastTime || "08:30",
      "Good morning, Khwla 🌞",
      "My Cherry, breakfast time! Please have something nourishing. I love you."
    );

    addDue(
      userId,
      "lunch",
      s.lunchTime || "13:00",
      "A little lunch reminder 🥗",
      "My Sweetheart, please take a lunch break. I'm so proud of you."
    );

    addDue(
      userId,
      "dinner",
      s.dinnerTime || "19:30",
      "Dinner time, my Blossom 🌙",
      "Meri Pyaaaariiiii Khwlaaaaaaaa, dinner time! Take care of yourself. ♡"
    );
  }

  // Dynamic water reminders
  if (s.waterReminders !== false) {
    const start = minuteOf(s.waterStart || "10:00");
    const end = minuteOf(s.waterEnd || "21:00");

    const interval = Math.max(
      30,
      Math.min(360, Number(s.waterEvery || 120))
    );

    if (start < 0 || end < 0) {
      console.log(`Invalid water reminder times for user ${userId}`);
      continue;
    }

    // If the end time is earlier than the start time,
    // the reminder window continues across midnight.
    const overnight = end < start;

    const inWindow = overnight
      ? currentMinute >= start || currentMinute < end
      : currentMinute >= start && currentMinute < end;

    if (inWindow) {
      const elapsed = overnight && currentMinute < start
        ? (1440 - start) + currentMinute
        : currentMinute - start;

      if (elapsed % interval <= 7) {
        const scheduledMinute =
          (start + Math.floor(elapsed / interval) * interval) % 1440;

        const scheduledTime = fmt(scheduledMinute);

        addDue(
          userId,
          `water_${scheduledTime}`,
          scheduledTime,
          "A little water break, Khwla 💧",
          "My Sunflower, have a little sip of water. I love you and I'm cheering for you!"
        );
      }
    }
  }
}

console.log(`Found ${due.length} reminder(s) due.`);

let sentCount = 0;

for (const item of due) {
  const sentRef = db.doc(
    `users/${item.userId}/sent/${item.key}`
  );

  const alreadySent = await sentRef.get();

  if (alreadySent.exists) {
    console.log(`Already sent; skipping: ${item.key}`);
    continue;
  }

  const deviceSnap = await db
    .collection(`users/${item.userId}/devices`)
    .get();

  const tokens = deviceSnap.docs
    .map(doc => ({
      id: doc.id,
      token: doc.data().token
    }))
    .filter(device => device.token);

  if (!tokens.length) {
    console.log(`No registered device tokens for user ${item.userId}`);
    continue;
  }

  console.log(`Sending ${item.key} to ${tokens.length} device(s).`);

  const response = await messaging.sendEachForMulticast({
    tokens: tokens.map(device => device.token),

    notification: {
      title: item.title,
      body: item.body
    },

    webpush: {
      notification: {
        icon: "https://khizar583.github.io/Bloom/icon.svg",
        badge: "https://khizar583.github.io/Bloom/icon.svg"
      },
      fcmOptions: {
        link: "https://khizar583.github.io/Bloom/"
      }
    }
  });

  console.log(
    `Firebase result for ${item.key}: ${response.successCount} successful, ${response.failureCount} failed.`
  );

  sentCount += response.successCount;

  for (let i = 0; i < response.responses.length; i++) {
    const error = response.responses[i].error;

    if (error) {
      console.log(
        `Device send error: ${error.code || "unknown"}`
      );

      if (
        [
          "messaging/registration-token-not-registered",
          "messaging/invalid-registration-token"
        ].includes(error.code)
      ) {
        await db.doc(
          `users/${item.userId}/devices/${tokens[i].id}`
        ).delete();

        console.log("Removed invalid device token.");
      }
    }
  }

  // Record the reminder only after Firebase accepts at least one send.
  if (response.successCount > 0) {
    await sentRef.set({
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      title: item.title
    });
  }
}

console.log(
  `Reminder scan ${dateKey} ${p.hour}:${p.minute} (${TZ}); sent ${sentCount} notification(s).`
);
