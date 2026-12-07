/* =====================================================================
   GAL BARBER — sincronização com o Firebase (Firestore)
   ---------------------------------------------------------------------
   Projeto: Gal Barber (gal-barber-cfb2d) — conta domatech.dev@gmail.com.
   SEM Auth por enquanto: o login do dono ainda não foi separado, então
   o admin continua com o PIN local e as regras do Firestore estão
   abertas de propósito (ver firestore.rules). Quando o login for
   separado, as regras serão restringidas.

   Como funciona:
   - As duas páginas leem serviços, barbeiros, reservas e configurações
     do Firestore com onSnapshot (ao vivo): reserva feita no cliente
     aparece na agenda do /admin na hora, em qualquer aparelho.
   - O localStorage continua como cache e como fallback: sem internet
     (ou se o Firebase falhar), tudo funciona como antes, só neste
     navegador. O que for feito offline fica numa fila local e é
     enviado quando a conexão voltar. As escritas usam setDoc com o
     id da reserva/serviço, então reenviar não duplica nada.
   - O PIN do dono NUNCA vai para o Firestore — fica só no localStorage.
   - Coleções: bookings, services, barbers, settings (doc "main"),
     notifications (gatilho p/ o backend de push) e adminTokens
     (tokens FCM dos aparelhos do dono).
   ===================================================================== */
(function(){
  "use strict";

  var GB = window.GB = window.GB || {};
  if(GB._loaded) return;
  GB._loaded = true;

  var LS_KEY = "galbarber_v1";               // mesma chave do app
  var PENDING_KEY = "galbarber_pending_v1";  // fila de escritas offline

  GB.online = false;
  GB.db = null;
  GB.fcmToken = null;

  /* Chave pública VAPID do FCM (Console do Firebase > Configurações do
     projeto > Cloud Messaging > Certificados de push na Web). Enquanto
     estiver vazia, o getToken tenta a chave padrão do projeto. */
  GB.fcmVapidKey = "";

  /* ---------------- fila de escritas pendentes (offline) ---------------- */
  function pendingLoad(){
    try{ var q = JSON.parse(localStorage.getItem(PENDING_KEY)); return Array.isArray(q) ? q : []; }
    catch(e){ return []; }
  }
  function pendingSave(q){
    try{ localStorage.setItem(PENDING_KEY, JSON.stringify(q)); }catch(e){}
  }
  function queueOp(op){
    var q = pendingLoad();
    q.push(op);
    pendingSave(q);
  }
  GB.pendingCount = function(){ return pendingLoad().length; };
  GB.pendingBookingIds = function(){
    var ids = [];
    pendingLoad().forEach(function(op){
      if(op && op.col === "bookings" && (op.type === "set" || op.type === "update") && ids.indexOf(op.id) === -1) ids.push(op.id);
    });
    return ids;
  };

  /* ---------------- limpeza dos dados (só campos conhecidos) ---------------- */
  function cleanBooking(b){
    return {
      id: b.id, code: b.code,
      serviceId: b.serviceId, serviceName: b.serviceName,
      price: Number(b.price) || 0, duration: Number(b.duration) || 0,
      barberId: b.barberId, barberName: b.barberName,
      date: b.date, time: b.time,
      clientName: b.clientName, clientPhone: String(b.clientPhone || ""),
      status: b.status || "aguardando", paid: !!b.paid,
      isNew: !!b.isNew, isTest: !!b.isTest,
      createdAt: b.createdAt || new Date().toISOString()
    };
  }
  function cleanService(s){
    return { id: s.id, name: s.name, price: Number(s.price) || 0, duration: Number(s.duration) || 0, featured: !!s.featured };
  }
  function cleanBarber(b){
    return { id: b.id, name: b.name, commission: Number(b.commission) || 0 };
  }
  function cleanSettings(st){
    return {
      rules: Array.isArray(st.rules) ? st.rules : null,
      pixKey: String(st.pixKey || ""),
      pixName: String(st.pixName || "Gal Barber"),
      pixCity: String(st.pixCity || "Santa Cecília"),
      ownerWhatsApp: String(st.ownerWhatsApp || "")
    };
  }

  /* ---------------- operações no Firestore ---------------- */
  function writeDoc(col, id, data){
    if(!GB.db) return Promise.reject(new Error("Firestore não iniciado"));
    return GB.db.collection(col).doc(id).set(data, { merge: true });
  }
  function deleteDoc(col, id){
    if(!GB.db) return Promise.reject(new Error("Firestore não iniciado"));
    return GB.db.collection(col).doc(id).delete();
  }
  function runOp(op){
    if(!GB.db) return Promise.reject(new Error("Firestore não iniciado"));
    if(op.type === "delete") return deleteDoc(op.col, op.id);
    return writeDoc(op.col, op.id, op.data); // "set" e "update" = upsert
  }
  function flushQueue(){
    if(!GB.db) return Promise.resolve();
    var q = pendingLoad();
    if(!q.length) return Promise.resolve();
    var remaining = [];
    var chain = Promise.resolve();
    q.forEach(function(op){
      chain = chain.then(function(){ return runOp(op); }).catch(function(){ remaining.push(op); });
    });
    return chain.then(function(){ pendingSave(remaining); });
  }
  GB.flushQueue = flushQueue;

  function doOrQueue(op){
    if(GB.db){
      return runOp(op).catch(function(){ queueOp(op); return false; });
    }
    queueOp(op);
    return Promise.resolve(false);
  }

  /* ---------------- API de escrita ---------------- */
  GB.createBooking = function(b){ return doOrQueue({ type: "set", col: "bookings", id: b.id, data: cleanBooking(b) }); };
  GB.updateBooking = function(id, patch){ return doOrQueue({ type: "update", col: "bookings", id: id, data: patch }); };
  GB.deleteBooking = function(id){ return doOrQueue({ type: "delete", col: "bookings", id: id }); };
  GB.saveService = function(s){ return doOrQueue({ type: "set", col: "services", id: s.id, data: cleanService(s) }); };
  GB.deleteService = function(id){ return doOrQueue({ type: "delete", col: "services", id: id }); };
  GB.saveBarber = function(b){ return doOrQueue({ type: "set", col: "barbers", id: b.id, data: cleanBarber(b) }); };
  GB.deleteBarber = function(id){ return doOrQueue({ type: "delete", col: "barbers", id: id }); };
  GB.saveSettings = function(st){ return doOrQueue({ type: "set", col: "settings", id: "main", data: cleanSettings(st) }); };
  GB.logNotification = function(b){
    var doc = {
      bookingId: b.id, code: b.code,
      clientName: b.clientName, clientPhone: String(b.clientPhone || ""),
      serviceName: b.serviceName, price: Number(b.price) || 0,
      date: b.date, time: b.time,
      createdAt: new Date().toISOString(), enviado: false
    };
    return doOrQueue({ type: "set", col: "notifications", id: b.id, data: doc });
  };
  GB.saveAdminToken = function(token){
    if(!token) return Promise.resolve(false);
    var h = 5381;
    for(var i = 0; i < token.length; i++){ h = ((h << 5) + h + token.charCodeAt(i)) >>> 0; }
    var doc = { token: token, createdAt: new Date().toISOString(), userAgent: String(navigator.userAgent || "").slice(0, 200) };
    return doOrQueue({ type: "set", col: "adminTokens", id: "tok-" + h.toString(16), data: doc });
  };

  /* ---------------- leitura ao vivo ---------------- */
  var handlers = { bookings: [], services: [], barbers: [], settings: [] };
  GB.onBookings = function(fn){ handlers.bookings.push(fn); };
  GB.onServices = function(fn){ handlers.services.push(fn); };
  GB.onBarbers = function(fn){ handlers.barbers.push(fn); };
  GB.onSettings = function(fn){ handlers.settings.push(fn); };
  function emit(kind, data){
    handlers[kind].forEach(function(fn){ try{ fn(data); }catch(e){} });
  }

  var _remoteIds = { bookings: [], services: [], barbers: [] };
  var _reconciled = {};
  /* Sobe para o Firestore os itens locais que ainda não estão lá
     (migração da primeira vez e itens criados offline). Só roda uma
     vez por coleção, no primeiro snapshot. */
  GB.reconcile = function(kind, localItems, writeFn){
    if(_reconciled[kind] || !GB.db || !Array.isArray(localItems)) return;
    _reconciled[kind] = true;
    var ids = _remoteIds[kind] || [];
    localItems.forEach(function(it){
      if(it && it.id && ids.indexOf(it.id) === -1){
        try{ writeFn(it); }catch(e){}
      }
    });
  };

  function subscribeAll(){
    if(!GB.db) return;
    function onErr(kind){
      return function(err){
        try{ console.warn("[Gal Barber] Firestore (" + kind + "):", err && err.message ? err.message : err); }catch(e){}
      };
    }
    try{
      GB.db.collection("bookings").onSnapshot(function(snap){
        var list = [];
        snap.forEach(function(d){ var b = d.data() || {}; b.id = d.id; list.push(b); });
        list.sort(function(a, b){
          if(a.date !== b.date) return a.date < b.date ? -1 : 1;
          return (a.time || "") < (b.time || "") ? -1 : 1;
        });
        _remoteIds.bookings = list.map(function(b){ return b.id; });
        emit("bookings", list);
      }, onErr("bookings"));
      GB.db.collection("services").onSnapshot(function(snap){
        var list = [];
        snap.forEach(function(d){ var s = d.data() || {}; s.id = d.id; list.push(s); });
        _remoteIds.services = list.map(function(s){ return s.id; });
        emit("services", list);
      }, onErr("services"));
      GB.db.collection("barbers").onSnapshot(function(snap){
        var list = [];
        snap.forEach(function(d){ var b = d.data() || {}; b.id = d.id; list.push(b); });
        _remoteIds.barbers = list.map(function(b){ return b.id; });
        emit("barbers", list);
      }, onErr("barbers"));
      GB.db.collection("settings").doc("main").onSnapshot(function(snap){
        if(snap.exists) emit("settings", snap.data() || {});
      }, onErr("settings"));
    }catch(e){
      try{ console.warn("[Gal Barber] Firestore: não consegui assinar as coleções.", e); }catch(e2){}
    }
  }

  /* ---------------- seed (só quando o Firestore está vazio) ---------------- */
  function seedIfEmpty(){
    if(!GB.db) return Promise.resolve();
    var settingsRef = GB.db.collection("settings").doc("main");
    return settingsRef.get().then(function(snap){
      var seeded = snap.exists && snap.data() && snap.data().seeded === true;
      if(seeded) return;
      return Promise.all([
        GB.db.collection("services").limit(1).get(),
        GB.db.collection("bookings").limit(1).get(),
        GB.db.collection("barbers").limit(1).get()
      ]).then(function(res){
        var noServices = res[0].empty, noBookings = res[1].empty, noBarbers = res[2].empty;
        if(!noServices && !noBookings && !noBarbers){
          return settingsRef.set({ seeded: true }, { merge: true }).catch(function(){});
        }
        var local = null;
        try{ local = JSON.parse(localStorage.getItem(LS_KEY)); }catch(e){}
        if(!local || !Array.isArray(local.services)) return;
        var batch = GB.db.batch();
        if(noServices) local.services.forEach(function(s){ batch.set(GB.db.collection("services").doc(s.id), cleanService(s)); });
        if(noBarbers) (local.barbers || []).forEach(function(b){ batch.set(GB.db.collection("barbers").doc(b.id), cleanBarber(b)); });
        if(noBookings) (local.bookings || []).forEach(function(b){ batch.set(GB.db.collection("bookings").doc(b.id), cleanBooking(b)); });
        if(!snap.exists) batch.set(settingsRef, Object.assign(cleanSettings(local), { seeded: true }));
        else batch.set(settingsRef, { seeded: true }, { merge: true });
        return batch.commit().catch(function(){});
      });
    }).catch(function(){});
  }

  /* ---------------- início ---------------- */
  GB.init = function(){
    if(typeof firebase === "undefined" || typeof firebaseConfig === "undefined"){
      try{ console.warn("[Gal Barber] Firebase indisponível (sem internet ou CDN bloqueado). Modo local (localStorage)."); }catch(e){}
      return Promise.resolve(false);
    }
    try{
      if(!firebase.apps.length) firebase.initializeApp(firebaseConfig);
      GB.db = firebase.firestore();
      var p = Promise.resolve();
      try{ p = GB.db.enablePersistence({ synchronizeTabs: true }); }catch(e){}
      return Promise.resolve(p).catch(function(){}).then(function(){
        GB.online = true;
        return seedIfEmpty();
      }).then(function(){
        subscribeAll();
        return flushQueue();
      }).then(function(){ return true; }).catch(function(){
        GB.online = true;
        try{ subscribeAll(); }catch(e){}
        return true;
      });
    }catch(e){
      try{ console.warn("[Gal Barber] Firebase não iniciou. Modo local (localStorage).", e); }catch(e2){}
      GB.db = null;
      return Promise.resolve(false);
    }
  };

  window.addEventListener("online", function(){ if(GB.db) flushQueue(); });

  /* ---------------- FCM: inscrição do aparelho do dono ----------------
     Só no /admin (é a única página que carrega o SDK messaging).
     O disparo do push com o app fechado ainda precisa de um backend
     (Cloud Function) — aqui fica pronta só a inscrição: service
     worker + token salvo em adminTokens. */
  GB.registerMessagingSW = function(path){
    if(!("serviceWorker" in navigator)) return Promise.resolve(null);
    return navigator.serviceWorker.register(path || "firebase-messaging-sw.js").then(function(reg){ return reg; }).catch(function(){ return null; });
  };
  GB.subscribeFCM = function(swReg){
    if(typeof firebase === "undefined" || typeof firebase.messaging !== "function") return Promise.resolve(null);
    try{
      var messaging = firebase.messaging();
      var opts = {};
      if(GB.fcmVapidKey) opts.vapidKey = GB.fcmVapidKey;
      if(swReg) opts.serviceWorkerRegistration = swReg;
      return messaging.getToken(opts).then(function(token){
        if(!token) return null;
        GB.fcmToken = token;
        return GB.saveAdminToken(token).then(function(){ return token; });
      }).catch(function(){ return null; });
    }catch(e){ return Promise.resolve(null); }
  };

})();
