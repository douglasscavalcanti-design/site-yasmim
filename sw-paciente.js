/* Notificações da Área do Paciente. O aviso chega sem conteúdo; o texto é buscado aqui, com a sessão do paciente. */
self.addEventListener("install", function () {
  self.skipWaiting();
});
self.addEventListener("activate", function (e) {
  e.waitUntil(self.clients.claim());
});
self.addEventListener("push", function (e) {
  e.waitUntil(
    fetch("/api/paciente/avisos", { credentials: "same-origin", cache: "no-store" })
      .then(function (r) {
        return r.ok ? r.json() : { novos: [] };
      })
      .catch(function () {
        return { novos: [] };
      })
      .then(function (d) {
        var a = (d && d.novos && d.novos[0]) || null;
        return self.registration.showNotification("Yasmim Araújo", {
          body: a ? a.texto : "Você tem uma novidade na Área do Paciente.",
          icon: "/apple-touch-icon.png",
          tag: "ya-aviso",
          renotify: true,
          data: { url: "/paciente" }
        });
      })
  );
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (cs) {
      for (var i = 0; i < cs.length; i++) {
        if (cs[i].url.indexOf("/paciente") > -1 && "focus" in cs[i]) {
          cs[i].navigate("/paciente");
          return cs[i].focus();
        }
      }
      return self.clients.openWindow("/paciente");
    })
  );
});
