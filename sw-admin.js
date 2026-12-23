/* V61: notificações do painel da Yasmim. O aviso chega sem conteúdo; o texto é buscado aqui, com a sessão do painel. */
self.addEventListener("install", function () {
  self.skipWaiting();
});
self.addEventListener("activate", function (e) {
  e.waitUntil(self.clients.claim());
});
self.addEventListener("push", function (e) {
  e.waitUntil(
    fetch("/api/admin/avisos?push=1", { credentials: "same-origin", cache: "no-store" })
      .then(function (r) {
        return r.ok ? r.json() : { novos: [] };
      })
      .catch(function () {
        return { novos: [] };
      })
      .then(function (d) {
        var n = (d && d.novos) || [],
          a = n[0] || null;
        return self.registration.showNotification("Painel · Yasmim Araújo", {
          body: a
            ? a.texto + (n.length > 1 ? " (+" + (n.length - 1) + " novidade" + (n.length > 2 ? "s" : "") + ")" : "")
            : "Você tem novidades no painel.",
          icon: "/apple-touch-icon.png",
          tag: "ya-painel",
          renotify: true,
          data: { url: "/admin" }
        });
      })
  );
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (cs) {
      for (var i = 0; i < cs.length; i++) {
        if (cs[i].url.indexOf("/admin") > -1 && "focus" in cs[i]) {
          cs[i].navigate("/admin");
          return cs[i].focus();
        }
      }
      return self.clients.openWindow("/admin");
    })
  );
});
