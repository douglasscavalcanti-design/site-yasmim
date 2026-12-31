/* V28.5: lembretes e ligações entre telas. */
function abaDe(st) {
  for (var i = 0; i < ABAS.length - 1; i++) if (ABAS[i][2].indexOf(st) > -1) return ABAS[i][0];
  return "todos";
}
function irPedido(l) {
  F.tab = abaDe(l.status);
  F.q = l.nome || "";
  F.sv = "";
  F.bi = "";
  if (window.__ui) __ui.abrirAba("s");
  sol();
  window.scrollTo(0, 0);
}
function irFicha(pid) {
  if (window.abrirFicha) abrirFicha(pid);
  else if (window.__ui) __ui.abrirAba("c");
}
function iniMs(l) {
  var a = l.hdia ? l.hdia + "T" + l.hhora : String(l.agendado || "");
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(a)) return 0;
  var t = Date.parse(a.slice(0, 16) + ":00-03:00");
  return isNaN(t) ? 0 : t;
}
function quandoCurto(l) {
  var t = iniMs(l);
  if (!t) return "";
  var d = l.hdia || String(l.agendado).slice(0, 10),
    hj = (D.agora_recife && D.agora_recife.dia) || D.hoje,
    am = new Date(Date.parse(hj + "T12:00:00Z") + 864e5).toISOString().slice(0, 10),
    h = l.hhora || String(l.agendado).slice(11, 16);
  return (d === hj ? "hoje" : d === am ? "amanhã" : d.split("-").reverse().slice(0, 2).join("/")) + " às " + h;
}
function lembreteTx(l) {
  return (
    "Olá, " +
    String(l.nome || "").split(" ")[0] +
    "! Passando para lembrar do seu atendimento" +
    (l.servico && !/informa/i.test(l.servico) ? " de " + nCom(l.servico) : "") +
    " " +
    quandoCurto(l) +
    ". Qualquer imprevisto, me avise por aqui. Até lá! – Yasmim"
  );
}
function gcal(l) {
  var t = iniMs(l);
  if (!t) return "";
  var u = function (x) {
    return new Date(x)
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  };
  return (
    "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" +
    encodeURIComponent("Atendimento: " + l.nome + (l.servico ? " – " + nCom(l.servico) : "")) +
    "&dates=" +
    u(t) +
    "/" +
    u(t + 36e5) +
    "&details=" +
    encodeURIComponent("WhatsApp: " + fm(l.whatsapp) + (l.notas ? "\nAnotações: " + l.notas : "")) +
    "&location=" +
    encodeURIComponent([l.endereco, l.bairro].filter(Boolean).join(" – "))
  );
}
function lembreteSit(l) {
  var t = iniMs(l),
    lb = Number(l.lembrete) || 0;
  if (!l.paciente_id) return ["Sem Área do Paciente: lembre pelo WhatsApp.", "attn"];
  if (lb === -2) return ["O lembrete automático não chegou ao celular: lembre pelo WhatsApp.", "attn"];
  if (lb > 0) return ["Lembrete automático enviado ✓", "ok"];
  if (t && t - Date.now() <= 26 * 36e5) return ["Lembrete automático sai em instantes.", "info"];
  return ["Lembrete automático: 1 dia antes.", "info"];
}
function proximos(pro) {
  var c = h("div", { class: "k prox" }),
    hd = h("div", { class: "prox-hd" }, [
      h("h3", 0, "Próximos atendimentos"),
      h(
        "button",
        { type: "button", class: "t sm", onclick: agendaCelular },
        D.agenda_link ? "Agenda no celular ✓" : "Pôr na agenda do celular"
      ),
      h("button", { type: "button", class: "t sm", onclick: avisosCelular }, "Avisos no celular"),
      h(
        "button",
        {
          type: "button",
          class: "t sm",
          onclick: function () {
            passkeysModal();
          }
        },
        "Entrar com digital"
      )
    ]);
  c.appendChild(hd);
  if (!pro.length) {
    c.appendChild(h("span", { class: "muted" }, "Nenhum atendimento confirmado com data."));
    return c;
  }
  pro.slice(0, 6).forEach(function (l) {
    var sit = lembreteSit(l),
      r = h("div", { class: "prox-it" });
    r.appendChild(
      h("div", { class: "prox-q" }, [
        h("strong", { class: "prox-d" }, quandoCurto(l) || dt(new Date(l.agendado).getTime())),
        h("span", 0, " · " + l.nome + (l.bairro ? " · " + l.bairro : ""))
      ])
    );
    r.appendChild(h("small", { class: "prox-l " + sit[1] }, sit[0]));
    var ac = h("div", { class: "prox-a" });
    ac.appendChild(
      h("a", { class: "t sm", href: wl(l, lembreteTx(l)), target: "_blank", rel: "noopener" }, "Lembrar pelo WhatsApp")
    );
    ac.appendChild(
      h(
        "button",
        {
          type: "button",
          class: "t sm",
          onclick: function () {
            irPedido(l);
          }
        },
        "Ver pedido"
      )
    );
    if (l.paciente_id)
      ac.appendChild(
        h(
          "button",
          {
            type: "button",
            class: "t sm",
            onclick: function () {
              irFicha(l.paciente_id);
            }
          },
          "Ficha"
        )
      );
    r.appendChild(ac);
    c.appendChild(r);
  });
  if (pro.length > 6)
    c.appendChild(
      h(
        "button",
        {
          type: "button",
          class: "t sm",
          onclick: function () {
            F.tab = "conf";
            F.q = "";
            __ui.abrirAba("s");
            sol();
          }
        },
        "Ver todos os confirmados (" + pro.length + ")"
      )
    );
  return c;
}
function agendaCelular() {
  var U = window.__ui;
  U.modal("Atendimentos na agenda do celular", function (bd, close) {
    var link = D.agenda_link || "";
    bd.appendChild(
      U.el(
        "p",
        "muted",
        "Seus atendimentos confirmados aparecem sozinhos na agenda do seu celular, com aviso 1 dia antes e 2 horas antes. Quando você confirma, remarca ou cancela no painel, a agenda acompanha."
      )
    );
    if (!link) {
      bd.appendChild(
        U.el(
          "p",
          "muted",
          "Clique em Criar meu link. Ele é secreto: quem tiver o link vê os nomes e endereços dos atendimentos, então não compartilhe."
        )
      );
      var a0 = U.actions(bd);
      a0.append(
        U.btn("Fechar", "t", close),
        U.btn("Criar meu link", "s", function () {
          var b = this;
          b.disabled = true;
          api("/api/admin/agenda-celular", { gerar: 1 })
            .then(function (r) {
              D.agenda_link = r.link;
              close();
              agendaCelular();
              load();
            })
            .catch(function (e) {
              b.disabled = false;
              U.toast(U.msgErr(e), "err");
            });
        })
      );
      return;
    }
    var w = link.replace(/^https:/, "webcal:"),
      g = "https://calendar.google.com/calendar/r?cid=" + encodeURIComponent(w);
    var box = U.el("div", "agc");
    box.append(
      U.el("b", "", "iPhone"),
      U.el("p", "muted", "Toque no botão abaixo pelo iPhone e confirme “Assinar”."),
      h("a", { class: "s sm", href: w }, "Adicionar no iPhone"),
      U.el("b", "", "Android / Google Agenda"),
      U.el(
        "p",
        "muted",
        "Abra pelo computador ou navegador, entre na sua conta Google e confirme “Adicionar”. O Google atualiza a cada algumas horas; o painel continua sendo o registro principal."
      ),
      h("a", { class: "s sm", href: g, target: "_blank", rel: "noopener" }, "Adicionar no Google Agenda"),
      U.el("b", "", "Ou copie o link"),
      (function () {
        var i = U.inp("text", link);
        i.readOnly = true;
        i.onclick = function () {
          i.select();
        };
        return i;
      })()
    );
    bd.appendChild(box);
    var ac = U.actions(bd);
    ac.append(
      U.btn("Copiar link", "t", function () {
        (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(
          function () {
            U.toast("Link copiado.");
          },
          function () {
            U.toast("Selecione o link e copie.", "err");
          }
        );
      }),
      U.btn("Trocar o link", "t", function () {
        close();
        U.ask(
          "Trocar o link?",
          "O link antigo para de funcionar e você precisará adicionar o novo no celular.",
          "Trocar link",
          false,
          function () {
            api("/api/admin/agenda-celular", { gerar: 1 })
              .then(function (r) {
                D.agenda_link = r.link;
                agendaCelular();
                load();
              })
              .catch(function (e) {
                U.toast(U.msgErr(e), "err");
              });
          }
        );
      }),
      U.btn("Desligar", "t", function () {
        close();
        U.ask(
          "Desligar a agenda no celular?",
          "Os atendimentos param de aparecer na agenda do celular.",
          "Desligar",
          true,
          function () {
            api("/api/admin/agenda-celular", { desligar: 1 })
              .then(function () {
                D.agenda_link = "";
                load();
                U.toast("Agenda no celular desligada.");
              })
              .catch(function (e) {
                U.toast(U.msgErr(e), "err");
              });
          }
        );
      }),
      U.btn("Fechar", "s", close)
    );
  });
}

/* V38: link de avaliação do Google (perfil da empresa) */
function googleModal() {
  var U = window.__ui;
  U.modal("Link de avaliação do Google", function (bd, close) {
    var i = U.inp("url", D.google_avaliar || "", "https://g.page/r/…/review");
    bd.append(
      h(
        "p",
        { class: "muted" },
        "No perfil da empresa no Google, toque em “Pedir avaliações” e copie o link. Cole aqui. Para desligar, apague o campo e salve."
      ),
      U.fld("Link", i)
    );
    var a = U.actions(bd);
    a.append(
      U.btn("Cancelar", "t", close),
      U.btn("Salvar", "s", function () {
        U.run(
          this,
          api("/api/admin/google", { url: i.value.trim() }),
          i.value.trim() ? "Link do Google salvo." : "Link do Google removido."
        ).then(function (x) {
          if (x) close();
        });
      })
    );
  });
}
