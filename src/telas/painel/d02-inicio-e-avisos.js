/* ---------- dados ---------- */
function dayKey(ts) {
  var d = new Date(Number(ts) || 0);
  return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
}
function paidTs(x) {
  return Number(x.atualizado) || Number(x.criado) || 0;
}
function days(n) {
  var base = new Date();
  base.setHours(0, 0, 0, 0);
  var a = [];
  for (var i = n - 1; i >= 0; i--) {
    var d = new Date(base.getTime() - i * 864e5);
    a.push({
      k: dayKey(d.getTime()),
      l: ("0" + d.getDate()).slice(-2) + "/" + ("0" + (d.getMonth() + 1)).slice(-2),
      f: d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" })
    });
  }
  return a;
}
function visitsChart() {
  var ds = days(PD),
    M = {};
  (D.vis || []).forEach(function (x) {
    M[x.dia] = x;
  });
  var L = {};
  (D.leads || []).forEach(function (l) {
    var k = dayKey(l.criado);
    L[k] = (L[k] || 0) + 1;
  });
  return iline({
    title: "Visitas, cliques e solicitações",
    labels: ds.map(function (d) {
      return d.l;
    }),
    full: ds.map(function (d) {
      return d.f;
    }),
    series: [
      {
        name: "Visitantes",
        color: "#526B45",
        data: ds.map(function (d) {
          return M[d.k] ? +M[d.k].unicos || 0 : 0;
        })
      },
      {
        name: "Cliques no WhatsApp",
        color: "#B8A06A",
        data: ds.map(function (d) {
          return M[d.k] ? +M[d.k].wa || 0 : 0;
        })
      },
      {
        name: "Solicitações",
        color: "#A3392A",
        data: ds.map(function (d) {
          return L[d.k] || 0;
        })
      }
    ]
  });
}
function revenueChart() {
  var ds = days(PD),
    idx = {};
  ds.forEach(function (d, i) {
    idx[d.k] = i;
  });
  var rec = ds.map(function () {
      return 0;
    }),
    aber = ds.map(function () {
      return 0;
    });
  U.lancs().forEach(function (x) {
    var v = Number(x.valor) || 0;
    if (x.status === "pago") {
      var i = idx[dayKey(paidTs(x))];
      if (i != null) rec[i] += v;
    } else if (x.status === "pendente" || x.status === "comprovante_enviado") {
      var j = idx[dayKey(x.criado)];
      if (j != null) aber[j] += v;
    }
  });
  return iline({
    title: "Receita por dia",
    money: true,
    labels: ds.map(function (d) {
      return d.l;
    }),
    full: ds.map(function (d) {
      return d.f;
    }),
    series: [
      { name: "Recebido", color: "#526B45", data: rec, fmt: brl },
      { name: "A receber (lançado)", color: "#B8A06A", data: aber, fmt: brl }
    ]
  });
}
function monthsChart() {
  var now = new Date(),
    ms = [];
  for (var i = 11; i >= 0; i--) {
    var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    ms.push({
      k: d.getFullYear() * 12 + d.getMonth(),
      l: MESES[d.getMonth()],
      f: d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })
    });
  }
  var idx = {};
  ms.forEach(function (m, i) {
    idx[m.k] = i;
  });
  var rec = ms.map(function () {
      return 0;
    }),
    aber = ms.map(function () {
      return 0;
    });
  U.lancs().forEach(function (x) {
    var v = Number(x.valor) || 0,
      t = new Date(x.status === "pago" ? paidTs(x) : Number(x.criado)),
      i = idx[t.getFullYear() * 12 + t.getMonth()];
    if (i == null) return;
    if (x.status === "pago") rec[i] += v;
    else if (x.status === "pendente" || x.status === "comprovante_enviado") aber[i] += v;
  });
  return ibar({
    title: "Receita por mês",
    labels: ms.map(function (m) {
      return m.l;
    }),
    full: ms.map(function (m) {
      return m.f;
    }),
    series: [
      { name: "Recebido", color: "#526B45", data: rec },
      { name: "A receber", color: "#B8A06A", data: aber }
    ]
  });
}
function tipoDonut() {
  var g = { pacote: 0, avulso: 0, outro: 0 };
  U.lancs().forEach(function (x) {
    if (x.status !== "pago") return;
    var v = Number(x.valor) || 0;
    if (x.tipo === "pacote") g.pacote += v;
    else if (x.tipo === "avulso") g.avulso += v;
    else g.outro += v;
  });
  return idonut({
    title: "Recebido por tipo",
    empty: "Nenhum pagamento confirmado ainda.",
    center: function (t) {
      return "R$ " + short(t);
    },
    centerLabel: "recebido",
    fmt: brl,
    items: [
      { label: "Pacotes", value: g.pacote, color: "#526B45" },
      { label: "Sessões avulsas", value: g.avulso, color: "#B8A06A" },
      { label: "Outros", value: g.outro, color: "#8a8f80" }
    ]
  });
}

/* ---------- avisos do dia ---------- */
function goFin(chip) {
  UI.chip = chip;
  U.abrirAba("f");
  finAll();
}
/* V51: lista dos erros do servidor (onde e quando). Não mostra dados de pacientes. */
function areaErro(r) {
  r = String(r || "");
  if (/^\/api\/admin/.test(r)) return "Painel";
  if (/^\/api\/paciente/.test(r)) return "Área do Paciente";
  if (/^\/api\/(lead|agenda)/.test(r)) return "Agendamento pelo site";
  if (/^\/api\/reviews/.test(r)) return "Avaliações";
  return "Site";
}
function quandoErro(t) {
  try {
    return new Date(Number(t)).toLocaleString("pt-BR", {
      timeZone: "America/Recife",
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch (_) {
    return "";
  }
}
function errosModal() {
  U.modal("Erros do site", function (bd, close) {
    bd.appendChild(
      el(
        "p",
        "ask",
        "Quando algo dá errado no site, fica anotado aqui. Se continuar acontecendo, avise quem cuida do site e mande um print desta tela."
      )
    );
    var ul = el("ul", "erros-lista");
    (D.erros || []).forEach(function (x) {
      var li = el("li");
      li.append(
        el("b", "", areaErro(x.rota) + " · " + quandoErro(x.ultimo) + (x.vezes > 1 ? " · " + x.vezes + " vezes" : "")),
        el("br"),
        el("small", "", (x.metodo || "") + " " + (x.rota || "") + " — " + (x.msg || ""))
      );
      ul.appendChild(li);
    });
    bd.appendChild(ul);
    var acs = actions(bd);
    acs.append(btn("Fechar", "t", close));
    var ok = btn("Marcar como visto", "s", function () {
      run(ok, api("/api/admin/erros", { todos: 1 }), "Erros marcados como vistos").then(function (r) {
        if (!r) return;
        close();
        if (window.painel) painel();
      });
    });
    acs.append(ok);
  });
}
function atencao() {
  var itens = [],
    nv = (D.leads || []).filter(function (l) {
      return l.status === "Novo" || l.status === "Em contato";
    }),
    novos = nv.length,
    velhos = nv.filter(function (l) {
      return Date.now() - l.criado > 864e5;
    }).length,
    conf = U.lancs().filter(function (x) {
      return x.status === "comprovante_enviado";
    }),
    pend = U.lancs().filter(function (x) {
      return x.status === "pendente";
    }),
    msgs = (D.mensagens || []).filter(function (m) {
      return !m.lida;
    }).length;
  if (novos)
    itens.push([
      velhos ? "attn" : "info",
      novos +
        (novos === 1 ? " solicitação" : " solicitações") +
        " para responder" +
        (velhos ? " (" + velhos + " há mais de 24 horas)" : ""),
      "Abrir",
      function () {
        if (window.F) F.tab = "resp";
        U.abrirAba("s");
        if (window.lista) lista();
      }
    ]);
  /* V51: erros do servidor ainda não vistos */
  var errs = D.erros || [];
  if (errs.length) {
    var vz = errs.reduce(function (t, x) {
      return t + (Number(x.vezes) || 1);
    }, 0);
    itens.unshift([
      "attn",
      "O site teve " +
        (vz === 1 ? "1 erro" : vz + " erros") +
        " recentemente. Pode ter atrapalhado alguém: veja onde aconteceu.",
      "Ver",
      errosModal
    ]);
  }
  if (conf.length)
    itens.push([
      "attn",
      conf.length +
        (conf.length === 1 ? " comprovante para conferir" : " comprovantes para conferir") +
        " (" +
        brl(U.sum(conf)) +
        ")",
      "Conferir",
      function () {
        goFin("comprovante_enviado");
      }
    ]);
  var hoje = dayKey(Date.now()),
    amanha = dayKey(Date.now() + 864e5);
  (D.leads || [])
    .filter(function (l) {
      return l.status === "Agendado" && l.agendado && [hoje, amanha].indexOf(String(l.agendado).slice(0, 10)) > -1;
    })
    .sort(function (a, b) {
      return String(a.agendado).localeCompare(String(b.agendado));
    })
    .slice(0, 4)
    .forEach(function (l) {
      var d = new Date(l.agendado);
      itens.push([
        "ok",
        (String(l.agendado).slice(0, 10) === hoje ? "Hoje" : "Amanhã") +
          " às " +
          d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) +
          " — " +
          l.nome +
          (l.servico && !/informa/i.test(l.servico) ? " · " + nCom(l.servico) : ""),
        "WhatsApp",
        function () {
          window.open(
            wl(
              l,
              "Olá, " +
                String(l.nome).split(" ")[0] +
                "! Passando para lembrar do nosso atendimento " +
                (String(l.agendado).slice(0, 10) === hoje ? "hoje" : "amanhã") +
                " às " +
                d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) +
                ". Até já!"
            ),
            "_blank"
          );
        }
      ]);
    });
  /* V30 P4c: 1ª sessão de pacote em até 24h sem pagamento confirmado. A Yasmim decide; o sistema não cancela sozinho. */
  (D.pacotes || [])
    .filter(function (k) {
      return ["aguardando_pagamento", "em_conferencia"].indexOf(k.status) > -1;
    })
    .forEach(function (k) {
      var l = (D.leads || []).filter(function (x) {
          return Number(x.id) === Number(k.lead_id) && x.status === "Agendado";
        })[0],
        t = l && window.iniMs ? iniMs(l) : 0;
      if (t && t > Date.now() && t - Date.now() <= 24 * 3600e3)
        itens.unshift([
          "attn",
          "Pagamento pendente para a sessão de " +
            (dayKey(t) === hoje ? "hoje" : "amanhã") +
            " — " +
            l.nome +
            " · pacote " +
            k.nome +
            (k.status === "em_conferencia" ? " (comprovante para conferir)" : ""),
          "Decidir",
          function () {
            if (window.irPedido) irPedido(l);
          }
        ]);
    });
  (D.pacotes || [])
    .filter(function (k) {
      return k.status === "ativo" && k.vence && k.saldo > 0 && k.vence <= dayKey(Date.now() + 7 * 864e5);
    })
    .forEach(function (k) {
      itens.push([
        "info",
        "Pacote " +
          k.nome +
          " de " +
          U.pnome(k.paciente_id) +
          " — " +
          U.prazoPk(k).t.replace(/^V/, "v") +
          ", ainda " +
          (U.faltamPk(k) === 1 ? "falta 1 sessão" : "faltam " + U.faltamPk(k) + " sessões"),
        "Ver ficha",
        function () {
          if (window.abrirFicha) abrirFicha(k.paciente_id, "pacotes");
        }
      ]);
    });
  /* V38: atendimento confirmado nos próximos 3 dias sem ficha de saúde */
  (D.leads || [])
    .filter(function (l) {
      var t = window.iniMs ? iniMs(l) : 0,
        pid = window.pacDoLead ? pacDoLead(l) : l.paciente_id;
      return (
        l.status === "Agendado" &&
        t > Date.now() &&
        t - Date.now() <= 3 * 864e5 &&
        pid &&
        !(window.temFichaSaude && temFichaSaude(pid))
      );
    })
    .slice(0, 4)
    .forEach(function (l) {
      var pid = window.pacDoLead ? pacDoLead(l) : l.paciente_id;
      itens.push([
        "info",
        "Ficha de saúde de " +
          l.nome +
          " ainda não preenchida (atendimento " +
          (window.quandoCurto ? quandoCurto(l) : "em breve") +
          ")",
        "Preencher",
        function () {
          if (window.abrirFicha) abrirFicha(pid, "saude");
        }
      ]);
    });
  if ((D.espera || []).length)
    itens.push([
      "info",
      D.espera.length + (D.espera.length === 1 ? " pessoa na lista de espera" : " pessoas na lista de espera"),
      "Ver lista",
      esperaModal
    ]);
  if (msgs)
    itens.push([
      "info",
      msgs + (msgs === 1 ? " mensagem nova" : " mensagens novas") + " pelo site",
      "Abrir",
      function () {
        U.abrirAba("m");
      }
    ]);
  if (pend.length)
    itens.push([
      "wait",
      brl(U.sum(pend)) + " a receber em " + pend.length + (pend.length === 1 ? " lançamento" : " lançamentos"),
      "Ver",
      function () {
        goFin("pendente");
      }
    ]);
  var c = el("div", "k atencao");
  c.appendChild(el("h3", "", "O que fazer hoje"));
  if (!itens.length) c.appendChild(el("p", "okline", "✓ Tudo em dia. Nenhuma pendência no momento."));
  itens.forEach(function (i) {
    var r = el("div", "att " + i[0]);
    r.append(el("span", "", i[1]), U.btn(i[2], "t sm", i[3]));
    c.appendChild(r);
  });
  return c;
}
/* V38: lista de espera (site e Área do Paciente). Ao abrir horários, quem tem Área do Paciente já recebe aviso; os outros, pelo WhatsApp. */
function esperaModal() {
  U.modal("Lista de espera", function (bd, close) {
    var L = D.espera || [];
    bd.appendChild(
      el(
        "p",
        "muted",
        "Pessoas que não acharam horário. Quando você abrir horários, quem tem Área do Paciente recebe um aviso sozinho. Para os outros, chame pelo WhatsApp."
      )
    );
    if (!L.length) bd.appendChild(el("p", "", "Ninguém na lista agora."));
    L.forEach(function (e) {
      var r = el("div", "lrow"),
        m = el("div", "lmain"),
        w = String(e.whatsapp || ""),
        wa = el("a", "b", "WhatsApp"),
        txt =
          "Olá, " +
          String(e.nome || "").split(" ")[0] +
          "! Aqui é a Yasmim. Abri novos horários na agenda" +
          (e.turno ? " (você preferia " + String(e.turno).toLowerCase() + ")" : "") +
          ". Quer marcar? Pode agendar pelo site ou me responder por aqui.";
      wa.href =
        "https://wa.me/" +
        (w.indexOf("55") === 0 && w.length >= 12 ? w : "55" + w) +
        "?text=" +
        encodeURIComponent(txt);
      wa.target = "_blank";
      wa.rel = "noopener";
      m.append(
        el("b", "", e.nome),
        el(
          "small",
          "",
          [
            window.nCom ? nCom(e.servico) : e.servico,
            e.turno ? "prefere " + e.turno : "",
            e.bairro,
            e.paciente_id ? "tem Área do Paciente" : "",
            "desde " + new Date(Number(e.criado)).toLocaleDateString("pt-BR")
          ]
            .filter(Boolean)
            .join(" · ")
        )
      );
      if (e.obs) m.appendChild(el("small", "", "“" + e.obs + "”"));
      var ac = el("div", "lact");
      ac.append(
        wa,
        btn("Tirar da lista", "t sm", function () {
          var b = this;
          confirma({
            titulo: "Tirar da lista de espera",
            texto: e.nome + " sai da lista e não recebe mais aviso quando abrir horário.",
            ok: "Tirar da lista"
          }).then(function (sim) {
            if (sim)
              run(b, api("/api/admin/espera", { id: e.id, acao: "remover" }), "Removido da lista.").then(function (x) {
                if (x) {
                  close();
                  esperaModal();
                }
              });
          });
        })
      );
      r.append(m, ac);
      bd.appendChild(r);
    });
    var a = actions(bd);
    a.appendChild(btn("Fechar", "t", close));
  });
}
window.esperaModal = esperaModal;
function card(title, sub, node, cls) {
  var c = el("div", "k " + (cls || ""));
  c.appendChild(el("h3", "", title));
  if (sub) c.appendChild(el("small", "", sub));
  c.appendChild(node);
  return c;
}

var painel0 = window.painel;
window.painel = function () {
  painel0();
  try {
    /* painel() marca os lugares: avisos do dia, receita por mês e os dois gráficos diários */
    var p = $("p"),
      sa = p.querySelector("[data-slot=atencao]"),
      sm = p.querySelector("[data-slot=meses]");
    if (sa) sa.replaceWith(atencao());
    if (sm) {
      var row = el("div", "g2");
      row.append(
        card("Receita por mês", "Últimos 12 meses · passe o mouse ou toque nas barras", monthsChart()),
        card("Recebido por tipo", "Pagamentos confirmados", tipoDonut())
      );
      sm.replaceWith(row);
    }
    [
      ["vis", visitsChart],
      ["rev", revenueChart]
    ].forEach(function (x) {
      var n = p.querySelector("[data-chart=" + x[0] + "]");
      if (n) n.replaceWith(x[1]());
    });
  } catch (e) {
    if (window.console) console.error(e);
  }
};

/* ---------- selos no menu ---------- */
window.badges = function () {
  var map = {
    s: (D.leads || []).filter(function (l) {
      return l.status === "Novo" || l.status === "Em contato";
    }).length,
    f: U.lancs().filter(function (x) {
      return x.status === "comprovante_enviado";
    }).length,
    m: (D.mensagens || []).filter(function (x) {
      return !x.lida;
    }).length
  };
  [].forEach.call(document.querySelectorAll(".tabs button"), function (b) {
    var o = b.querySelector(".bdg");
    if (o) o.remove();
    var n = map[b.dataset.t];
    if (n) b.appendChild(el("span", "bdg", n));
  });
};
