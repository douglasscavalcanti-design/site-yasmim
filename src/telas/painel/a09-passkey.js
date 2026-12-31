/* V65: passkeys do painel (entrar com digital, rosto ou PIN do aparelho, sem digitar a senha). */
function pkErro(e) {
  var m = e && e.message;
  if (m === "passkey_ja_cadastrada") return "Este aparelho já tem uma passkey do painel.";
  if (m === "limite_de_passkeys") return "Limite de 10 passkeys. Remova uma antiga antes.";
  if (m === "senha_necessaria") return "Digite a senha do painel para criar a passkey.";
  if (m === "senha_incorreta") return "Senha incorreta. Nada foi criado.";
  if (m === "muitas_tentativas") return "Muitas tentativas. Espere 15 minutos.";
  if (m === "sem_suporte") return "Este navegador não permite passkey. Use o Chrome, o Safari ou o Edge atualizados.";
  return "Não foi possível criar a passkey. Tente de novo.";
}
function passkeysModal(aoMudar) {
  var U = window.__ui;
  U.modal("Entrar com digital ou rosto (passkey)", function (bd, close) {
    bd.appendChild(
      U.el(
        "p",
        "muted",
        "Com a passkey você entra no painel usando a digital, o rosto ou o PIN deste aparelho, sem digitar a senha. Ela fica guardada só no aparelho (ou na sua conta Google/Apple) e não funciona em sites falsos. A senha continua valendo."
      )
    );
    var ls = U.el("div", "ps-lista"),
      t = U.el("p", "muted", ""),
      sn = U.inp("password", "", "Senha do painel", { autocomplete: "current-password", maxlength: 128 }),
      a = U.actions(bd);
    bd.insertBefore(ls, a);
    bd.insertBefore(U.fld("Para criar, confirme a senha do painel", sn), a);
    bd.insertBefore(t, a);
    var bt = U.btn("Criar passkey neste aparelho", "s", null);
    a.append(U.btn("Fechar", "t", close), bt);
    function lista() {
      ls.textContent = "Carregando…";
      return YAPK.lista("admin")
        .then(function (r) {
          ls.textContent = "";
          if (!r.passkeys.length) {
            ls.appendChild(U.el("p", "muted", "Nenhuma passkey criada ainda."));
            return;
          }
          r.passkeys.forEach(function (k) {
            var li = U.el("div", "ps-item");
            li.append(
              U.el(
                "span",
                "",
                k.nome +
                  " · criada em " +
                  U.dstr(k.criado) +
                  (k.ultimo ? " · último uso " + U.dstr(k.ultimo) : " · ainda não usada")
              ),
              U.btn("Remover", "t sm", function () {
                U.confirma({
                  titulo: "Remover esta passkey?",
                  texto: "Este aparelho volta a entrar só com a senha.",
                  ok: "Remover",
                  perigo: true
                }).then(function (ok) {
                  if (!ok) return;
                  YAPK.remover("admin", k.id)
                    .then(function () {
                      U.toast("Passkey removida.");
                      lista();
                      if (aoMudar) aoMudar();
                    })
                    .catch(function () {
                      U.toast("Não foi possível remover. Tente de novo.", "err");
                    });
                });
              })
            );
            ls.appendChild(li);
          });
        })
        .catch(function () {
          ls.textContent = "Não foi possível carregar a lista.";
        });
    }
    lista();
    if (!YAPK.existe()) {
      bt.disabled = true;
      t.textContent = "Este navegador não permite passkey. Use o Chrome, o Safari ou o Edge atualizados.";
      return;
    }
    bt.onclick = function () {
      if (!sn.value) {
        t.textContent = "Digite a senha do painel para criar a passkey.";
        sn.focus();
        return;
      }
      bt.disabled = true;
      t.textContent = "Siga o que aparecer no aparelho (digital, rosto ou PIN)…";
      YAPK.criar("admin", YAPK.aparelho(), sn.value)
        .then(function () {
          sn.value = "";
          t.textContent = "Pronto ✓. Na próxima vez, toque em “Entrar com passkey” na tela de entrada.";
          U.toast("Passkey criada.");
          try {
            localStorage.setItem("ya_pk_admin", "1");
          } catch (e) {}
          lista();
          if (aoMudar) aoMudar();
        })
        .catch(function (e) {
          t.textContent = e && e.cancelado ? "Cancelado. Nada foi criado." : pkErro(e);
        })
        .then(function () {
          bt.disabled = false;
        });
    };
  });
}
/* Destaque no Início para quem ainda não criou passkey neste aparelho. "Agora não" esconde por 30 dias. */
function passkeyDestaque(box) {
  if (!window.YAPK) return;
  try {
    if (localStorage.getItem("ya_pk_admin") === "1") return;
    if (Number(localStorage.getItem("ya_pk_depois") || 0) > Date.now()) return;
  } catch (e) {}
  YAPK.suportado().then(function (ok) {
    if (!ok) return;
    box.textContent = "";
    box.append(
      h("div", { class: "av-cel-tx" }, [
        h("b", 0, "Entre com a digital ou o rosto"),
        h("span", 0, "Crie uma passkey neste aparelho e entre no painel sem digitar a senha. É mais seguro.")
      ]),
      h("div", { class: "av-cel-ac" }, [
        h(
          "button",
          {
            type: "button",
            class: "s sm",
            onclick: function () {
              passkeysModal(function () {
                box.hidden = true;
              });
            }
          },
          "Criar passkey"
        ),
        h(
          "button",
          {
            type: "button",
            class: "t sm",
            onclick: function () {
              try {
                localStorage.setItem("ya_pk_depois", String(Date.now() + 30 * 864e5));
              } catch (e) {}
              box.hidden = true;
            }
          },
          "Agora não"
        )
      ])
    );
    box.hidden = false;
  });
}
/* Tela de entrada: botão "Entrar com passkey". */
(function () {
  var w = $("pkw"),
    b = $("pkb");
  if (!w || !b || !window.YAPK || !YAPK.existe()) return;
  w.hidden = false;
  b.onclick = function () {
    var er = $("err");
    er.className = "";
    er.textContent = "";
    b.disabled = true;
    YAPK.entrar("admin", { manter: $("lm").checked })
      .then(function () {
        try {
          localStorage.setItem("ya_pk_admin", "1");
        } catch (e) {}
        return load();
      })
      .catch(function (e) {
        var m = e && e.message;
        if (e && e.cancelado) return;
        er.textContent =
          m === "passkey_desconhecida" || m === "passkey_senha_trocada"
            ? "Essa passkey não vale mais (a senha mudou ou ela foi removida). Entre com a senha e crie outra."
            : m === "muitas_tentativas"
              ? "Muitas tentativas. Aguarde um minuto e tente de novo."
              : "Não foi possível entrar com a passkey. Tente de novo ou use a senha.";
      })
      .then(function () {
        b.disabled = false;
      });
  };
})();
