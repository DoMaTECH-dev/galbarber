/* =====================================================================
   GAL BARBER — service worker do Firebase Cloud Messaging (FCM)
   ---------------------------------------------------------------------
   Precisa ficar na RAIZ do site (firebase-messaging-sw.js) para
   controlar as duas páginas (cliente e /admin).
   Não contém nenhuma chave secreta: só a config pública do app
   (a mesma de firebase-config.js) e os SDKs do Firebase.
   A notificação de reserva nova com o app fechado é disparada por um
   backend (Cloud Function, a fazer depois), que envia uma mensagem
   de dados com clientName, serviceName, date, time e bookingId.
   ===================================================================== */
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");
importScripts("firebase-config.js");

firebase.initializeApp(firebaseConfig);
var messaging = firebase.messaging();

function fmtDataDate(iso){
  if(!iso) return "";
  var p = String(iso).split("-");
  return p.length === 3 ? p[2] + "/" + p[1] : iso;
}

messaging.onBackgroundMessage(function(payload){
  var data = (payload && payload.data) || {};
  var notif = (payload && payload.notification) || {};
  var title = notif.title || "Nova reserva — Gal Barber";
  var parts = [];
  if(data.clientName) parts.push(data.clientName);
  if(data.serviceName) parts.push(data.serviceName);
  var when = "";
  if(data.date) when = fmtDataDate(data.date);
  if(data.time) when += (when ? " às " : "") + data.time;
  if(when) parts.push(when);
  var body = notif.body || parts.join(" — ") || "Você recebeu uma nova reserva.";
  var options = {
    body: body,
    icon: "images/logo.png",
    badge: "images/logo.png",
    tag: data.bookingId || "gal-barber-nova-reserva",
    data: { url: "admin/", bookingId: data.bookingId || "" }
  };
  return self.registration.showNotification(title, options);
});

self.addEventListener("notificationclick", function(event){
  event.notification.close();
  var url = (event.notification.data && event.notification.data.url) || "admin/";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(function(list){
      for(var i = 0; i < list.length; i++){
        if(list[i].url.indexOf("/admin/") !== -1) return list[i].focus();
      }
      return clients.openWindow(url);
    })
  );
});
