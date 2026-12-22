function aval() {
  var a = $("a");
  a.textContent = "";
  a.appendChild(
    h("div", { class: "l gcfg" }, [
      h("b", 0, "Avaliações no Google"),
      h(
        "small",
        0,
        D.google_avaliar
          ? "Link salvo: quem dá 4 ou 5 estrelas pela Área do Paciente é convidado a avaliar também no Google."
          : "Quando o perfil da empresa no Google estiver verificado, cole aqui o link de avaliação. Até lá, as avaliações ficam só no site."
      ),
      h("div", { class: "a" }, [
        h(
          "button",
          { class: "t", type: "button", onclick: googleModal },
          D.google_avaliar ? "Trocar link do Google" : "Colar link do Google"
        )
      ])
    ])
  );
  if (!D.reviews.length) a.appendChild(h("p", 0, "Nenhuma avaliação ainda."));
  D.reviews.forEach(function (r) {
    var s = "";
    for (var i = 0; i < r.nota; i++) s += "★";
    var act = function (x) {
      return function () {
        var p = api("/api/admin/review", { id: r.id, acao: x }),
          ok = {
            aprovar: "Avaliação publicada no site.",
            ocultar: "Avaliação ocultada do site.",
            apagar: "Avaliação apagada."
          }[x];
        if (window.__ui) __ui.run(null, p, ok);
        else p.then(load);
      };
    };
    var pub = function () {
        pergunta(
          "Publicar avaliação",
          "A avaliação de " +
            r.nome +
            " (" +
            r.nota +
            " " +
            (r.nota === 1 ? "estrela" : "estrelas") +
            ") vai aparecer no site, para qualquer pessoa ver.",
          "Publicar no site",
          false,
          act("aprovar")
        );
      },
      ocu = function () {
        pergunta(
          "Ocultar do site",
          "A avaliação de " + r.nome + " sai do site, mas continua guardada aqui. Você pode publicar de novo depois.",
          "Ocultar",
          false,
          act("ocultar")
        );
      };
    a.appendChild(
      h("div", { class: "l" }, [
        h("div", { class: "h" }, [
          h("b", 0, s + " " + r.nome),
          h("span", { class: "tag" }, r.aprovada ? "Publicada" : "Aguardando")
        ]),
        h("small", 0, (r.atendimento || "") + " · " + dt(r.criado)),
        h("p", 0, r.comentario || "(sem comentário)"),
        h("div", { class: "a" }, [
          r.aprovada
            ? h("button", { class: "t", onclick: ocu }, "Ocultar do site")
            : h("button", { class: "s", onclick: pub }, "Aprovar e publicar"),
          maisBtn([
            {
              t: "Apagar avaliação",
              danger: true,
              f: function () {
                pergunta(
                  "Apagar avaliação",
                  "Apagar a avaliação de " + r.nome + "? Ela sai do painel e do site. Esta ação não pode ser desfeita.",
                  "Apagar",
                  true,
                  act("apagar")
                );
              }
            }
          ])
        ])
      ])
    );
  });
}
function msgs() {
  var a = $("m");
  a.textContent = "";
  if (!D.mensagens.length) a.appendChild(h("p", 0, "Nenhuma mensagem ainda."));
  D.mensagens.forEach(function (r) {
    var d = r.contato.replace(/\D/g, ""),
      em = r.contato.indexOf("@") > 0,
      link = "";
    if (!em && d.length >= 10)
      link = h(
        "a",
        {
          class: "b",
          href:
            "https://wa.me/" +
            (d.indexOf("55") === 0 && d.length >= 12 ? d : "55" + d) +
            "?text=" +
            encodeURIComponent("Olá, " + r.nome.split(" ")[0] + "! Aqui é a Yasmim, recebi sua mensagem pelo site."),
          target: "_blank",
          rel: "noopener"
        },
        "WhatsApp"
      );
    else if (em)
      link = h(
        "a",
        { class: "b", style: "background:#1F2A17", href: "mailto:" + encodeURIComponent(r.contato.split("?")[0]) },
        "Responder por e-mail"
      );
    a.appendChild(
      h("div", { class: "l" }, [
        h("div", { class: "h" }, [h("b", 0, r.nome), h("span", { class: "tag" }, r.lida ? "Lida" : "Nova")]),
        h("small", 0, (!em && d.length >= 10 ? fm(d) : r.contato) + " · " + dt(r.criado)),
        h("p", 0, r.mensagem),
        h("div", { class: "a" }, [
          link,
          r.lida
            ? ""
            : h(
                "button",
                {
                  class: "s",
                  onclick: function () {
                    api("/api/admin/msg", { id: r.id, lida: 1 }).then(load);
                  }
                },
                "Marcar como lida"
              ),
          maisBtn([
            {
              t: "Apagar mensagem",
              danger: true,
              f: function () {
                pergunta(
                  "Apagar mensagem",
                  "Apagar a mensagem de " + r.nome + "? Esta ação não pode ser desfeita.",
                  "Apagar",
                  true,
                  function () {
                    api("/api/admin/msg", { id: r.id, apagar: 1 }).then(load);
                  }
                );
              }
            }
          ])
        ])
      ])
    );
  });
}
$("bootretry").onclick = function () {
  $("bootretry").hidden = true;
  $("bootmsg").textContent = "Verificando sua sessão…";
  load();
};
load();
var IDLE = null;
function idleReset() {
  clearTimeout(IDLE);
  IDLE = setTimeout(
    function () {
      if (LOGGED) {
        sair(true);
        $("err").className = "ok";
        $("err").textContent = "Sessão encerrada por inatividade. Entre novamente.";
      }
    },
    30 * 60 * 1000
  );
}
["click", "keydown", "touchstart", "mousemove", "scroll"].forEach(function (ev) {
  document.addEventListener(ev, idleReset, { passive: true });
});
idleReset();
