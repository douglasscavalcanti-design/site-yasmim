/* Meus horários (V28): a Yasmim abre os horários; tudo começa fechado. O site público mostra só o que está aberto. */
(function () {
  "use strict";
  /* V44: confirmações e avisos com as janelas do painel (sem as caixas do navegador) */
  function pede(t, x, ok, perigo, fn) {
    if (window.__ui && __ui.ask) __ui.ask(t, x, ok, perigo, fn);
    else if (window.confirm(x)) fn();
  }
  function erro(m) {
    if (window.__ui && __ui.toast) __ui.toast(m, "err");
    else window.alert(m);
  }
  var DS = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"],
    MS = [
      "janeiro",
      "fevereiro",
      "março",
      "abril",
      "maio",
      "junho",
      "julho",
      "agosto",
      "setembro",
      "outubro",
      "novembro",
      "dezembro"
    ];
  var HORAS = [];
  for (var i = 7 * 2; i <= 20 * 2; i++) HORAS.push(("0" + Math.floor(i / 2)).slice(-2) + ":" + (i % 2 ? "30" : "00"));
  var W = null; /* segunda-feira da semana exibida (AAAA-MM-DD) */
  var SEL = null; /* no celular: o dia mostrado (um por vez) */
  var CEL = window.matchMedia ? window.matchMedia("(max-width: 620px)") : null;
  function celular() {
    return !!(CEL && CEL.matches);
  }
  if (CEL) {
    var re = function () {
      if (window.D && document.getElementById("h") && window.horarios) window.horarios();
    };
    if (CEL.addEventListener) CEL.addEventListener("change", re);
    else if (CEL.addListener) CEL.addListener(re);
  }
  /* "Últimas mudanças": mesmas palavras do painel (Aguardando confirmação, Confirmado), real com vírgula e data no formato brasileiro */
  function bonito(t) {
    return String(t || "")
      .replace(/\b(Novo|Agendado)\b/g, function (m) {
        return lb(m);
      })
      .replace(/R\$ (\d+)\.(\d{2})/g, "R$ $1,$2")
      .replace(/(\d{4})-(\d{2})-(\d{2})/g, "$3/$2/$1");
  }
  function iso(d) {
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function parse(s) {
    var p = s.split("-");
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  function soma(s, n) {
    var d = parse(s);
    d.setDate(d.getDate() + n);
    return iso(d);
  }
  function segunda(s) {
    var d = parse(s),
      w = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - w);
    return iso(d);
  }
  function br(s) {
    var p = s.split("-");
    return p[2] + "/" + p[1];
  }
  function aviso(t) {
    var a = document.getElementById("hz-av");
    if (a) a.textContent = t || "";
  }
  function reservaEm(dia, hora) {
    return (D.leads || []).filter(function (l) {
      return l.hdia === dia && l.hhora === hora && ["Novo", "Em contato", "Agendado"].indexOf(l.status) > -1;
    })[0];
  }
  function aberto(dia, hora) {
    return (D.horarios || []).some(function (x) {
      return x.dia === dia && x.hora === hora;
    });
  }
  function chamar(b) {
    return api("/api/admin/horarios", b);
  }
  function alterna(dia, hora, ok) {
    var ab = aberto(dia, hora),
      r = reservaEm(dia, hora);
    if (ab && r && !ok) {
      pede(
        "Fechar horário com pedido",
        "Já existe um pedido de " +
          r.nome +
          " neste horário. Fechar o horário NÃO cancela o atendimento; depois, remarque ou cancele em Solicitações.",
        "Fechar mesmo assim",
        true,
        function () {
          alterna(dia, hora, true);
        }
      );
      return;
    }
    chamar({ acao: ab ? "fechar" : "abrir", itens: [{ dia: dia, hora: hora }] })
      .then(function (x) {
        D.horarios = (D.horarios || []).filter(function (y) {
          return !(y.dia === dia && y.hora === hora);
        });
        if (!ab) D.horarios.push({ dia: dia, hora: hora });
        if (ab && x.reservados && x.reservados.length)
          aviso(
            "Horário fechado. O atendimento de " +
              x.reservados[0].nome +
              " continua reservado: remarque ou cancele em Solicitações."
          );
        else if (!ab && x.espera)
          aviso(
            "Horário aberto. " +
              (x.espera === 1 ? "1 pessoa está" : x.espera + " pessoas estão") +
              " na lista de espera" +
              (x.espera_avisados
                ? " (" +
                  x.espera_avisados +
                  " já " +
                  (x.espera_avisados === 1 ? "recebeu" : "receberam") +
                  " aviso na Área do Paciente)"
                : "") +
              ": veja em Início › Ver lista."
          );
        else aviso("");
        horarios();
      })
      .catch(function () {
        erro("Não foi possível salvar. Tente de novo.");
      });
  }
  function nav(txt, fn) {
    return h("button", { class: "b", type: "button", onclick: fn }, txt);
  }
  window.horarios = function () {
    var box = document.getElementById("h");
    if (!box) return;
    box.textContent = "";
    var agora = D.agora_recife || { dia: iso(new Date()), hora: "00:00" },
      hoje = agora.dia,
      cel = celular();
    if (!W) W = segunda(hoje);
    var fim = soma(W, 6);
    if (!SEL || SEL < W || SEL > fim) SEL = hoje >= W && hoje <= fim ? hoje : W;
    var cfg = D.agenda_cfg || { intervalo: 30, antecedencia_h: 12, prazo_h: 12 };
    var d1 = parse(W),
      d2 = parse(fim),
      titulo =
        d1.getDate() +
        (d1.getMonth() !== d2.getMonth() ? " de " + MS[d1.getMonth()] : "") +
        " a " +
        d2.getDate() +
        " de " +
        MS[d2.getMonth()];
    var tem = (D.horarios || []).filter(function (x) {
      return x.dia >= W && x.dia <= fim;
    }).length;
    box.appendChild(
      h("div", { class: "hz-hd" }, [
        h("div", 0, [
          h("h2", 0, "Meus horários"),
          h(
            "small",
            0,
            "Tudo começa fechado. Toque num horário para abrir ou fechar; o que você abrir aparece no site na hora."
          )
        ]),
        h("div", { class: "hz-nav" }, [
          nav("‹", function () {
            W = soma(W, -7);
            horarios();
          }),
          h("b", 0, titulo),
          nav("›", function () {
            W = soma(W, 7);
            horarios();
          })
        ])
      ])
    );
    box.appendChild(
      h("div", { class: "hz-ac" }, [
        nav("Repetir semana passada", function () {
          chamar({ acao: "repetir", de: soma(W, -7) })
            .then(function (x) {
              aviso(
                x.copiados
                  ? x.copiados + " horários copiados da semana passada."
                  : "A semana passada não tinha horários abertos, ou os mesmos já estavam abertos."
              );
              return load();
            })
            .then(function () {
              horarios();
            })
            .catch(function () {
              erro("Não foi possível repetir.");
            });
        }),
        nav("Fechar a semana", function () {
          if (!tem) {
            aviso("Esta semana já está fechada.");
            return;
          }
          pede(
            "Fechar a semana",
            "Fechar todos os horários abertos desta semana? Pedidos já feitos não são cancelados.",
            "Fechar a semana",
            true,
            function () {
              chamar({ acao: "fechar-semana", de: W })
                .then(function (x) {
                  aviso(
                    x.reservados && x.reservados.length
                      ? "Semana fechada. " +
                          (x.reservados.length === 1
                            ? "1 atendimento continua reservado"
                            : x.reservados.length + " atendimentos continuam reservados") +
                          ": remarque ou cancele em Solicitações."
                      : "Semana fechada."
                  );
                  return load();
                })
                .then(function () {
                  horarios();
                })
                .catch(function () {
                  erro("Não foi possível fechar.");
                });
            }
          );
        })
      ])
    );
    box.appendChild(h("p", { id: "hz-av", class: "hz-av", role: "status", "aria-live": "polite" }));
    var nab = function (dia) {
      return (D.horarios || []).filter(function (x) {
        return x.dia === dia;
      }).length;
    };
    if (cel) {
      /* celular: escolhe o dia e vê só ele */
      var dc = h("div", { class: "chips hz-dias", role: "tablist", "aria-label": "Dia da semana" });
      for (var k = 0; k < 7; k++)
        (function (k) {
          var dia = soma(W, k),
            n = nab(dia);
          dc.appendChild(
            h(
              "button",
              {
                type: "button",
                role: "tab",
                class: "chipb" + (dia === SEL ? " on" : "") + (dia < hoje ? " passou" : ""),
                "aria-selected": dia === SEL ? "true" : "false",
                onclick: function () {
                  SEL = dia;
                  horarios();
                }
              },
              [DS[k].slice(0, 3) + " " + dia.slice(8, 10) + " ", h("i", 0, n ? String(n) : "–")]
            )
          );
        })(k);
      box.appendChild(dc);
    }
    var grid = h("div", { class: "hz-g" });
    for (var i = 0; i < 7; i++)
      (function (i) {
        var dia = soma(W, i);
        if (cel && dia !== SEL) return;
        var passouDia = dia < hoje,
          card = h("div", { class: "hz-d" + (passouDia ? " passou" : "") }),
          abertos = nab(dia);
        card.appendChild(
          h("div", { class: "hz-dh" }, [
            h("b", 0, DS[i] + ", " + br(dia)),
            h("small", 0, passouDia ? "já passou" : abertos ? abertos + " abertos" : "fechado")
          ])
        );
        var ch = h("div", { class: "hz-c" });
        HORAS.forEach(function (hr) {
          /* horários que já passaram ficam travados: não há o que abrir ou fechar */
          var ab = aberto(dia, hr),
            r = reservaEm(dia, hr),
            passou = passouDia || (dia === hoje && hr <= agora.hora),
            cl = "hz-h" + (r ? " res" : ab ? " on" : "") + (passou ? " past" : "");
          var b = h(
            "button",
            {
              type: "button",
              class: cl,
              "aria-pressed": ab ? "true" : "false",
              "aria-label":
                hr + (r ? ", reservado por " + r.nome : ab ? ", aberto" : ", fechado") + (passou ? ", já passou" : ""),
              onclick: function () {
                if (!passou) alterna(dia, hr);
              }
            },
            hr
          );
          if (passou) b.disabled = true;
          if (r) b.title = (r.status === "Agendado" ? "Confirmado: " : "Aguardando confirmação: ") + r.nome;
          ch.appendChild(b);
        });
        card.appendChild(ch);
        grid.appendChild(card);
      })(i);
    box.appendChild(grid);
    box.appendChild(
      h(
        "p",
        { class: "hz-lg" },
        "Escuro: aberto. Vinho: tem pedido ou atendimento. Claro: fechado. Apagado: já passou."
      )
    );
    var iv = h("input", { type: "number", min: "0", max: "240", value: cfg.intervalo }),
      an = h("input", { type: "number", min: "0", max: "720", value: cfg.antecedencia_h }),
      pz = h("input", { type: "number", min: "1", max: "168", value: cfg.prazo_h });
    var cf = h("div", { class: "hz-cf" }, [
      h("h3", 0, "Ajustes da agenda"),
      h("label", 0, ["Intervalo entre atendimentos (minutos)", iv]),
      h("label", 0, ["Antecedência mínima para reservar (horas)", an]),
      h("label", 0, ["Prazo da reserva sem resposta (horas)", pz]),
      h(
        "small",
        0,
        "Cada atendimento dura 60 minutos. Depois do prazo sem resposta, o horário volta a ficar livre no site."
      ),
      h(
        "button",
        {
          class: "s",
          type: "button",
          onclick: function () {
            chamar({ acao: "cfg", intervalo: +iv.value, antecedencia_h: +an.value, prazo_h: +pz.value })
              .then(function (x) {
                D.agenda_cfg = x.agenda_cfg;
                aviso("Ajustes salvos.");
              })
              .catch(function () {
                erro("Confira os números: intervalo 0 a 240, antecedência 0 a 720, prazo 1 a 168.");
              });
          }
        },
        "Salvar ajustes"
      )
    ]);
    box.appendChild(cf);
    var hs = (D.agenda_hist || []).slice(0, 12);
    if (hs.length) {
      var lt = h("div", { class: "hz-hs" }, [h("h3", 0, "Últimas mudanças")]);
      hs.forEach(function (x) {
        lt.appendChild(
          h(
            "p",
            0,
            dt(x.ts) +
              " · " +
              (x.quem === "sistema" ? "Sistema" : x.quem === "paciente" ? "Paciente" : "Yasmim") +
              " · " +
              (x.nome || "") +
              " · " +
              ({
                reservou: "reservou",
                status: "mudou a situação",
                remarcou: "remarcou",
                reserva_expirada: "reserva sem resposta expirou"
              }[x.acao] || x.acao) +
              (x.detalhe ? " (" + bonito(x.detalhe) + ")" : "")
          )
        );
      });
      box.appendChild(lt);
    }
  };
})();
