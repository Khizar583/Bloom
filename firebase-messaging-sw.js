// Firebase Cloud Messaging background service worker.
// Keep this file at the same path as index.html.
importScripts("https://www.gstatic.com/firebasejs/11.10.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyBmig6cTc1ukySIVQp0XTjPIembJuomE9M",
  authDomain: "bloom-569b8.firebaseapp.com",
  projectId: "bloom-569b8",
  storageBucket: "bloom-569b8.firebasestorage.app",
  messagingSenderId: "205129473414",
  appId: "1:205129473414:web:8dee52cd044b58ff60a007"
});
const messaging = firebase.messaging();
messaging.onBackgroundMessage(payload => {
  const title = payload.notification?.title || payload.data?.title || "A little reminder for Khwla ♡";
  const options = {
    body: payload.notification?.body || payload.data?.body || "Time for a little sip of water. 💧",
    icon: "./icon.svg",
    badge: "./icon.svg",
    data: { url: "./" }
  };
  self.registration.showNotification(title, options);
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(list=>{
    for(const c of list){if("focus" in c)return c.focus();}
    return clients.openWindow("./");
  }));
});
