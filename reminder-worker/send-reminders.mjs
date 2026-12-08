import admin from "firebase-admin";

const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!raw) throw new Error("Missing FIREBASE_SERVICE_ACCOUNT secret");
const serviceAccount = JSON.parse(raw);
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();
const messaging = admin.messaging();

const TZ = "Asia/Karachi";
const now = new Date();
const parts = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ, year:"numeric", month:"2-digit", day:"2-digit",
  hour:"2-digit", minute:"2-digit", hourCycle:"h23"
}).formatToParts(now);
const p = Object.fromEntries(parts.map(x=>[x.type,x.value]));
const dateKey = `${p.year}-${p.month}-${p.day}`;
const currentMinute = Number(p.hour)*60 + Number(p.minute);
const fmt = n => `${String(Math.floor(n/60)).padStart(2,"0")}:${String(n%60).padStart(2,"0")}`;
const due = [];

function minuteOf(t) {
  if (!/^([01]\\d|2[0-3]):[0-5]\\d$/.test(t || "")) return -1;
  const [h,m]=t.split(":").map(Number); return h*60+m;
}
function addDue(userId, settings, key, time, title, body) {
  const target=minuteOf(time);
  // Workflow runs every five minutes. A 7-minute window tolerates ordinary scheduler drift.
  if(target>=0 && currentMinute>=target && currentMinute-target<=7) {
    due.push({userId,key:`${dateKey}_${key}_${time.replace(":","")}`,title,body});
  }
}
const users = await db.collection("users").get();
for (const userDoc of users.docs) {
  const userId=userDoc.id, profile=userDoc.data(), s=profile.settings || {};
  if (s.mealReminders !== false) {
    addDue(userId,s,"breakfast",s.breakfastTime || "08:30","Good morning, Khwla 🌞","My Cherry, breakfast time! Please have something nourishing. I love you.");
    addDue(userId,s,"lunch",s.lunchTime || "13:00","A little lunch reminder 🥗","My Sweetheart, please take a lunch break. I'm so proud of you.");
    addDue(userId,s,"dinner",s.dinnerTime || "19:30","Dinner time, my Blossom 🌙","Meri Pyaaaariiiii Khwlaaaaaaaa, dinner time! Take care of yourself. ♡");
  }
  if (s.waterReminders !== false) {
    const start=minuteOf(s.waterStart || "10:00"), end=minuteOf(s.waterEnd || "21:00");
    const interval=Math.max(30,Math.min(360,Number(s.waterEvery || 120)));
    if(start>=0 && end>=start && currentMinute>=start && currentMinute<=end) {
      const elapsed=currentMinute-start;
      if(elapsed % interval <= 7) {
        const scheduled=start+Math.floor(elapsed/interval)*interval;
        addDue(userId,s,`water_${fmt(scheduled)}`,fmt(scheduled),"A little water break, Khwla 💧","My Sunflower, have a little sip of water. I love you and I'm cheering for you!");
      }
    }
  }
}
let sentCount=0;
for (const item of due) {
  const sentRef=db.doc(`users/${item.userId}/sent/${item.key}`);
  const already=await sentRef.get();
  if(already.exists) continue;
  const deviceSnap=await db.collection(`users/${item.userId}/devices`).get();
  const tokens=deviceSnap.docs.map(d=>({id:d.id,token:d.data().token})).filter(x=>x.token);
  if(!tokens.length) continue;
  // Create idempotency record before sending to prevent duplicate alerts if the workflow retries.
  await sentRef.create({createdAt:admin.firestore.FieldValue.serverTimestamp(),title:item.title});
  const response=await messaging.sendEachForMulticast({
    tokens:tokens.map(x=>x.token),
    notification:{title:item.title,body:item.body},
    webpush:{notification:{icon:"https://YOUR_GITHUB_USERNAME.github.io/YOUR_REPOSITORY/icon.svg",badge:"https://YOUR_GITHUB_USERNAME.github.io/YOUR_REPOSITORY/icon.svg"},fcmOptions:{link:"https://YOUR_GITHUB_USERNAME.github.io/YOUR_REPOSITORY/"}}
  });
  sentCount+=response.successCount;
  for(let i=0;i<response.responses.length;i++){
    const err=response.responses[i].error;
    if(err && ["messaging/registration-token-not-registered","messaging/invalid-registration-token"].includes(err.code)){
      await db.doc(`users/${item.userId}/devices/${tokens[i].id}`).delete();
    }
  }
}
console.log(`Reminder scan ${dateKey} ${p.hour}:${p.minute} (${TZ}); sent ${sentCount} notification(s).`);
