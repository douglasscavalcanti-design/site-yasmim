/* V61: notificações no celular da Yasmim (pedido novo, comprovante, mensagem, lista de espera). */
function avisosCelular() {
  var U = window.__ui;
  U.modal("Avisos no celular", function (bd, close) {
    bd.appendChild(
      U.el(
        "p",
        "muted",
        "Receba no celular, na hora, quando chegar um pedido novo, um comprovante de pagamento, uma mensagem pelo site ou alguém entrar na lista de espera. Ao tocar no aviso, o painel abre."
      )
    );
    var t = U.el("p", "muted", ""),
      a = U.actions(bd);
    bd.insertBefore(t, a);
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent),
      standalone =
        (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      t.textContent =
        ios && !standalone
          ? "No iPhone: abra o painel no Safari, toque em Compartilhar e em “Adicionar à Tela de Início”. Depois abra o painel pelo ícone criado e ative aqui."
          : "Este navegador não permite notificações. Abra o painel no Chrome (Android) ou pelo ícone na tela de início (iPhone).";
      a.append(U.btn("Fechar", "t", close));
      return;
    }
    if (Notification.permission === "denied") {
      t.textContent =
        "As notificações estão bloqueadas para este site nas configurações do navegador. Libere lá e tente de novo.";
      a.append(U.btn("Fechar", "t", close));
      return;
    }
    function chave(b64) {
      var p = "=".repeat((4 - (b64.length % 4)) % 4),
        r = atob((b64 + p).replace(/-/g, "+").replace(/_/g, "/")),
        u = new Uint8Array(r.length);
      for (var i = 0; i < r.length; i++) u[i] = r.charCodeAt(i);
      return u;
    }
    var bt = U.btn("Ativar neste celular", "s", null);
    a.append(U.btn("Fechar", "t", close), bt);
    t.textContent = "Verificando este aparelho…";
    bt.disabled = true;
    navigator.serviceWorker
      .register("/sw-admin.js", { scope: "/admin" })
      .then(function (reg) {
        return reg.pushManager.getSubscription().then(function (sub) {
          function estado(on) {
            bt.textContent = on ? "Desativar neste celular" : "Ativar neste celular";
            bt.className = on ? "t" : "s";
            t.textContent = on
              ? "Ativado neste aparelho ✓. O aviso mostra só um resumo (primeiro nome e o que chegou); os detalhes ficam no painel, protegidos pela sua senha."
              : "Toque em Ativar e permita as notificações quando o celular perguntar.";
            bt.disabled = false;
          }
          estado(!!sub);
          bt.onclick = function () {
            bt.disabled = true;
            if (sub) {
              var ep = sub.endpoint;
              sub
                .unsubscribe()
                .then(function () {
                  return api("/api/admin/push", { endpoint: ep, ativo: false });
                })
                .then(function () {
                  sub = null;
                  estado(false);
                  U.toast("Avisos desativados neste celular.");
                })
                .catch(function (e) {
                  bt.disabled = false;
                  U.toast(U.msgErr(e), "err");
                });
              return;
            }
            Notification.requestPermission().then(function (pm) {
              if (pm !== "granted") {
                t.textContent = "Permissão não concedida. Você pode ativar depois.";
                bt.disabled = false;
                return;
              }
              return api("/api/admin/push")
                .then(function (k) {
                  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave(k.chave) });
                })
                .then(function (s2) {
                  sub = s2;
                  return api("/api/admin/push", { endpoint: s2.endpoint, ativo: true });
                })
                .then(function () {
                  estado(true);
                  U.toast("Avisos ativados neste celular.");
                })
                .catch(function (e) {
                  bt.disabled = false;
                  t.textContent = "Não foi possível ativar agora. Tente de novo.";
                  U.toast(U.msgErr(e), "err");
                });
            });
          };
        });
      })
      .catch(function () {
        t.textContent = "Não foi possível preparar os avisos neste navegador.";
      });
  });
}

/* V64: destaque no topo do Início enquanto este aparelho não recebe os avisos. "Agora não" esconde por 7 dias. */
function avisosDestaque(box) {
  try {
    var ate = Number(localStorage.getItem("ya_avcel_depois") || 0);
    if (ate > Date.now()) return;
  } catch (e) {}
  if (typeof Notification !== "undefined" && Notification.permission === "denied") return;
  function mostra() {
    box.textContent = "";
    box.appendChild(
      h("div", { class: "av-cel-tx" }, [
        h("b", 0, "Receba os pedidos no celular"),
        h(
          "span",
          0,
          "Pedido novo, comprovante, mensagem e lista de espera chegam como notificação, sem abrir o painel."
        )
      ])
    );
    box.appendChild(
      h("div", { class: "av-cel-ac" }, [
        h("button", { type: "button", class: "s sm", onclick: avisosCelular }, "Ativar avisos"),
        h(
          "button",
          {
            type: "button",
            class: "t sm",
            onclick: function () {
              try {
                localStorage.setItem("ya_avcel_depois", String(Date.now() + 7 * 864e5));
              } catch (e) {}
              box.hidden = true;
            }
          },
          "Agora não"
        )
      ])
    );
    box.hidden = false;
  }
  if (!("serviceWorker" in navigator)) return mostra();
  navigator.serviceWorker
    .getRegistration("/admin")
    .then(function (reg) {
      return reg && reg.pushManager ? reg.pushManager.getSubscription() : null;
    })
    .then(function (sub) {
      if (!sub) mostra();
    })
    .catch(mostra);
}
